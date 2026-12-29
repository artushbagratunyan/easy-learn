import json
from io import BytesIO, StringIO
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import Client, TestCase, override_settings

from .models import Challenge, Lesson, Track
from .publication import publish_catalog
from .registry import APPROVED_CHECK_TYPES, FINAL_MISSION, PREREQUISITES, TRACK_SLUGS
from .views import CatalogThrottle

HTML_LESSON = "/api/lessons/html-foundations/"
HTML_MISSION = "/api/challenges/html-01/"
TRACK_FIELDS = {"slug", "name", "description", "order", "mission_count"}
LESSON_SUMMARY = {"slug", "title", "objective", "order"}
MISSION_SUMMARY = {"id", "title", "order", "difficulty", "prerequisites"}
CHECK_MISSION = HTML_MISSION + "check/"
VALID_HTML = '<p>Добро пожаловать на остров!</p>'



class SeededCatalog(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_learning_catalog", stdout=StringIO())
        cls.html = Track.objects.get(slug="html")
        cls.lesson = Lesson.objects.get(slug="html-foundations")
        cls.mission = Challenge.objects.get(mission_id="html-01")

    def draft_mission(self, mission_id, *, lesson=None, order=2):
        mission = Challenge.objects.get(pk=self.mission.pk)
        mission.pk = None
        mission.mission_id = mission_id
        if mission_id == FINAL_MISSION:
            mission.check_type = 'final_composite'
        mission.lesson = lesson
        mission.order = order
        mission.is_published = False
        mission.save(force_insert=True)
        return mission


class MissionCheckTests(SeededCatalog):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get("/api/csrf/").json()["csrf_token"]

    def post(self, body, url=CHECK_MISSION, **kwargs):
        return self.client.post(
            url, body, content_type="application/json", CONTENT_TYPE="application/json",
            HTTP_X_CSRFTOKEN=self.token, **kwargs,
        )

    def check(self, code, **kwargs):
        return self.post(json.dumps({"code": code}, ensure_ascii=False).encode("utf-8"), **kwargs)

    def assert_api_error(self, response, status, code):
        self.assertEqual(response.status_code, status)
        self.assertEqual(response.json()["error"]["code"], code)

    def assert_failed_check(self, code, criterion):
        response = self.check(code, REMOTE_ADDR=f"192.0.2.{getattr(self, 'failure_count', 0) + 1}")
        self.failure_count = getattr(self, "failure_count", 0) + 1
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(set(result), {"mission_id", "content_version", "passed", "feedback"})
        self.assertEqual(result["mission_id"], "html-01")
        self.assertIs(result["passed"], False)
        self.assertEqual([item["criterion"] for item in result["feedback"]], [criterion])
        self.assertEqual(set(result["feedback"][0]), {"criterion", "message"})

    def test_passes_normalized_unicode_html(self):
        variant = '<P > Добро&nbsp; <!-- примечание -->пожаловать  на остров! </P >'
        for solution in (VALID_HTML, variant):
            with self.subTest(solution=solution):
                response = self.check(solution)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json(), {"mission_id": "html-01", "content_version": 2, "passed": True, "feedback": []})

    def test_incomplete_incorrect_and_malformed_html(self):
        for source, criterion in (
            (self.mission.starter_code, "paragraph"),
            (VALID_HTML.replace("остров", "маяк"), "text"),
            (VALID_HTML.replace("</p>", ""), "syntax"),
            (VALID_HTML.replace("</p>", "</div>"), "syntax"),
            (VALID_HTML + "лишний текст", "paragraph"),
            ('<p><div>Добро пожаловать на остров!</div></p>', "syntax"),
        ):
            with self.subTest(criterion=criterion, source=source):
                self.assert_failed_check(source, criterion)

    def test_disallowed_elements_and_attributes(self):
        for source in (
            '<script></script>', '<style></style>', '<iframe></iframe>', '<svg></svg>', '<math></math>',
            '<img src="https://example.invalid/">', '<p onclick="">Привет</p>', '<p style="">Привет</p>',
            '<p href="https://example.invalid/">Привет</p>', '<div>' * 1500,
            '<p><p>Добро пожаловать на остров!</p></p>', '<p>Добро пожаловать на остров!</p>' * 150,
        ):
            with self.subTest(source=source[:50]):
                self.assert_failed_check(source, "syntax")

    def test_rejects_invalid_request_shape_and_types(self):
        for body in ({}, {"code": ""}, {"code": " \t\n"}, {"code": None}, {"code": 123},
                     {"code": False}, {"code": []}, {"code": {}}, [VALID_HTML], VALID_HTML):
            with self.subTest(body=body):
                self.assert_api_error(self.post(json.dumps(body)), 400, "invalid_input")

    def test_rejects_malformed_json_and_invalid_unicode(self):
        for body in (
            b"", b'{"code":', b'{"code":"\xff"}', b'{"code":"\\ud800"}', b'{"code":"one","code":"two"}',
            b"[" * 1000 + b"]" * 1000,
        ):
            with self.subTest(body=body[:50]):
                self.assert_api_error(self.post(body), 400, "invalid_input")

    def test_rejects_forged_results_and_does_not_expose_private_fields(self):
        Challenge.objects.filter(pk=self.mission.pk).update(validation_rules={"private-sentinel": "hidden"})
        mission = self.client.get(HTML_MISSION)
        self.assertEqual(mission.status_code, 200)
        self.assertNotContains(mission, "private-sentinel")
        self.assertNotIn("validation_rules", mission.json())
        for key in ("passed", "score", "completed", "reward", "user_id"):
            with self.subTest(key=key):
                response = self.post(json.dumps({"code": self.mission.starter_code, key: True}))
                self.assert_api_error(response, 400, "invalid_input")
        result = self.check(VALID_HTML.replace("остров", "private-sentinel"))
        self.assertIs(result.json()["passed"], False)
        self.assertNotContains(result, "private-sentinel")

    def test_code_size_measured_in_utf8_bytes(self):
        count, spaces = divmod(32768 - len(VALID_HTML.encode("utf-8")) - len("<!---->"), 2)
        exact = VALID_HTML + "<!--" + "я" * count + "-->" + " " * spaces
        self.assertEqual(len(exact.encode("utf-8")), 32768)
        self.assertIs(self.check(exact).json()["passed"], True)
        self.assert_api_error(self.check(exact + " "), 413, "request_too_large")

    def test_body_limit_is_independent_of_code_limit(self):
        solution = json.dumps({"code": VALID_HTML}).encode("utf-8")
        exact = solution.ljust(65536)
        self.assertIs(self.post(exact).json()["passed"], True)
        self.assert_api_error(self.post(exact + b" "), 413, "request_too_large")

    def test_actual_wsgi_body_limit_with_missing_or_misleading_length(self):
        class ShortReads(BytesIO):
            def read(self, size=-1):
                return super().read(min(size, 4096))

        solution = json.dumps({"code": VALID_HTML}).encode("utf-8")
        for declared in ("", str(len(solution))):
            with self.subTest(declared=declared):
                response = self.post(
                    solution, CONTENT_LENGTH=declared,
                    **{"wsgi.input": ShortReads(solution), "wsgi.input_terminated": True},
                )
                self.assertIs(response.json()["passed"], True)
                oversized = ShortReads(solution.ljust(65537))
                response = self.post(
                    solution, CONTENT_LENGTH=declared,
                    **{"wsgi.input": oversized, "wsgi.input_terminated": True},
                )
                self.assert_api_error(response, 413, "request_too_large")

    def test_invalid_declared_content_length_is_sanitized(self):
        for declared in ("nope", "-1", "999999999999999999999999"):
            with self.subTest(declared=declared):
                response = self.post(b'{"code":"ok"}', CONTENT_LENGTH=declared)
                self.assert_api_error(response, 400 if declared != "999999999999999999999999" else 413,
                                      "invalid_input" if declared != "999999999999999999999999" else "request_too_large")

    def test_unknown_and_unpublished_missions(self):
        self.draft_mission("html-02", lesson=self.lesson)
        for mission_id in ("unknown", "html-02"):
            with self.subTest(mission_id=mission_id):
                self.assert_api_error(
                    self.post('{"code":"text"}', url=f"/api/challenges/{mission_id}/check/"), 404, "not_found",
                )

    def test_unsupported_check_types(self):
        Challenge.objects.filter(pk=self.mission.pk).update(check_type="python")
        self.assert_api_error(self.check(VALID_HTML), 400, "invalid_input")

    def test_csrf_bootstrap_and_anonymous_origin_checks(self):
        client = Client(enforce_csrf_checks=True)
        body = json.dumps({"code": VALID_HTML})
        self.assert_api_error(client.post(CHECK_MISSION, body, content_type="application/json"), 403, "forbidden")
        bootstrap = client.get("/api/csrf/")
        self.assertEqual(set(bootstrap.json()), {"csrf_token"})
        self.assertIn("no-store", bootstrap.headers["Cache-Control"])
        self.assertTrue(bootstrap.cookies[settings.CSRF_COOKIE_NAME]["httponly"])
        self.assert_api_error(client.post(CHECK_MISSION, body, content_type="application/json"), 403, "forbidden")
        self.assert_api_error(self.check(VALID_HTML, HTTP_ORIGIN="https://example.invalid"), 403, "forbidden")
        self.assertIs(self.check(VALID_HTML, HTTP_ORIGIN="http://testserver").json()["passed"], True)

    def test_methods_and_media_type(self):
        for method in (self.client.get, self.client.put):
            response = method(CHECK_MISSION)
            self.assert_api_error(response, 405, "method_not_allowed")
            self.assertEqual(response.headers["Allow"], "POST")
        response = self.client.post("/api/csrf/")
        self.assert_api_error(response, 405, "method_not_allowed")
        self.assertEqual(response.headers["Allow"], "GET, HEAD")
        self.assert_api_error(self.client.post(
            CHECK_MISSION, {"code": VALID_HTML}, HTTP_X_CSRFTOKEN=self.token,
        ), 415, "unsupported_media_type")

    def test_shared_rolling_rate_limit_and_retry_after(self):
        peer = "192.0.2.12"
        with patch("apps.learning.check_rate.time", return_value=100.0) as clock:
            self.assert_api_error(self.post(b"malformed", REMOTE_ADDR=peer), 400, "invalid_input")
            clock.return_value = 110
            for _ in range(9):
                self.assertEqual(self.check(VALID_HTML, REMOTE_ADDR=peer).status_code, 200)
            clock.return_value = 159
            response = Client().post(
                CHECK_MISSION, {"code": VALID_HTML}, content_type="application/json",
                REMOTE_ADDR="::ffff:192.0.2.12", HTTP_X_FORWARDED_FOR="192.0.2.99",
            )
            self.assert_api_error(response, 429, "rate_limited")
            self.assertEqual(response.headers["Retry-After"], "1")
            self.assertEqual(self.check(VALID_HTML, REMOTE_ADDR="192.0.2.99").status_code, 200)
            clock.return_value = 160
            self.assertEqual(self.check(VALID_HTML, REMOTE_ADDR=peer).status_code, 200)
            response = self.check(VALID_HTML, REMOTE_ADDR=peer)
            self.assert_api_error(response, 429, "rate_limited")
            self.assertEqual(response.headers["Retry-After"], "10")


class CatalogModelTests(SeededCatalog):
    def test_db_constraints_and_deletion_protection(self):
        for operation in (
            lambda: Track.objects.filter(pk=self.html.pk).update(slug="final"),
            lambda: Track.objects.filter(pk=self.html.pk).update(order=0),
            lambda: Lesson.objects.update(order=101),
            lambda: Lesson.objects.create(slug="another", track=self.html, order=1),
            lambda: Challenge.objects.update(lesson=None),
            lambda: Challenge.objects.update(order=29),
            lambda: Challenge.objects.update(difficulty="expert"),
            lambda: Challenge.objects.update(mission_id="html-08"),
        ):
            with self.subTest(operation=operation), self.assertRaises(IntegrityError), transaction.atomic():
                operation()
        with self.assertRaises(ProtectedError):
            self.html.delete()
        with self.assertRaises(ProtectedError):
            self.lesson.delete()

    def test_stable_identifiers(self):
        self.mission.mission_id = "html-02"
        with self.assertRaises(ValidationError):
            self.mission.save()
        self.html.slug = "css"
        with self.assertRaises(ValidationError):
            self.html.save()

    def test_validates_lengths_utf8_and_json(self):
        self.mission.starter_code = "я" * 16384
        self.mission.full_clean()
        for field, value in (
            ("starter_code", "я" * 16385),
            ("starter_code", chr(0xD800)),
            ("explanation", "я" * 12001),
            ("description", " "),
            ("hints", {"text": "one"}),
            ("hints", ["a"] * 4),
            ("hints", ["я" * 2001]),
            ("public_criteria", []),
            ("public_criteria", [123]),
            ("validation_rules", []),
            ("validation_rules", {"bad": float("nan")}),
            ("check_type", "unsupported"),
        ):
            with self.subTest(field=field, value=type(value)):
                mission = Challenge.objects.get(pk=self.mission.pk)
                setattr(mission, field, value)
                with self.assertRaises(ValidationError) as error:
                    mission.full_clean()
                self.assertIn(field, error.exception.message_dict)

    def test_validates_mission_track_and_final_shape(self):
        mission = self.draft_mission("css-01", lesson=self.lesson, order=1)
        with self.assertRaises(ValidationError) as error:
            mission.full_clean()
        self.assertIn("lesson", error.exception.message_dict)
        with self.assertRaises(IntegrityError), transaction.atomic():
            self.draft_mission(FINAL_MISSION, lesson=self.lesson, order=29)
        with self.assertRaises(IntegrityError), transaction.atomic():
            self.draft_mission(FINAL_MISSION, order=7)
        final = self.draft_mission(FINAL_MISSION, order=29)
        with self.assertRaisesMessage(ValidationError, "approved mission registry"):
            publish_catalog(missions=[final.mission_id])

    def test_draft_graph_rejects_cycles_and_unapproved_cross_track_edges(self):
        second = self.draft_mission("html-02", lesson=self.lesson)
        third = self.draft_mission("html-03", lesson=self.lesson, order=3)
        second.prerequisites.add(second)
        with self.assertRaisesMessage(ValidationError, "approved mission registry"):
            publish_catalog()
        second.prerequisites.set([third])
        third.prerequisites.set([second])
        with self.assertRaisesMessage(ValidationError, "approved mission registry"):
            publish_catalog()
        third.prerequisites.set([second])
        second.prerequisites.set([self.mission, self.mission])
        self.assertEqual(second.prerequisites.count(), 1)
        second.related_tracks.add(self.html)
        with self.assertRaisesMessage(ValidationError, "Only the final mission"):
            publish_catalog()

    def test_publish_requires_complete_graph_and_unique_track_order(self):
        other_lesson = Lesson.objects.create(
            slug="another", track=self.html, title="Another", objective="Goal", content="Text", order=2,
        )
        second = self.draft_mission("html-02", lesson=other_lesson, order=1)
        with self.assertRaisesMessage(ValidationError, "approved mission registry"):
            publish_catalog(missions=["html-02"])
        second.prerequisites.add(self.mission)
        with self.assertRaisesMessage(ValidationError, "no approved check type"):
            publish_catalog(lessons=[other_lesson.slug], missions=["html-02"])
        other_lesson.refresh_from_db()
        self.assertFalse(other_lesson.is_published)
        with patch.dict(APPROVED_CHECK_TYPES, {"html-02": "html_structure"}), patch("apps.learning.publication.get_validator", return_value=True):
            with self.assertRaisesMessage(ValidationError, "requires a published lesson"):
                publish_catalog(missions=["html-02"])
            with self.assertRaisesMessage(ValidationError, "unique within each track"):
                publish_catalog(lessons=[other_lesson.slug], missions=["html-02"])
            second.order = 2
            second.save()
            Challenge.objects.filter(pk=self.mission.pk).update(is_published=False)
            with self.assertRaisesMessage(ValidationError, "requires published prerequisites"):
                publish_catalog(lessons=[other_lesson.slug], missions=["html-02"])
            publish_catalog(lessons=[other_lesson.slug], missions=["html-01", "html-02"])
        second.refresh_from_db()
        self.assertTrue(second.is_published)

    def test_seed_is_repeatable_and_preserves_existing_records(self):
        self.mission.validation_rules = {"private": "staff-only"}
        self.mission.save()
        call_command("seed_learning_catalog", stdout=StringIO())
        self.mission.refresh_from_db()
        self.assertEqual(self.mission.validation_rules, {"private": "staff-only"})
        self.assertEqual(Track.objects.count(), 4)
        self.assertEqual(Lesson.objects.count(), 1)
        self.assertEqual(Challenge.objects.count(), 1)
        self.lesson.title = "Existing edit"
        self.lesson.save()
        with self.assertRaisesMessage(CommandError, "Existing Lesson seed record differs"):
            call_command("seed_learning_catalog", stdout=StringIO())
        self.lesson.refresh_from_db()
        self.assertEqual(self.lesson.title, "Existing edit")


class CatalogAPITests(SeededCatalog):
    def assert_error(self, url, status, code):
        response = self.client.get(url)
        self.assertEqual(response.status_code, status)
        self.assertEqual(response.headers["Content-Type"], "application/json")
        self.assertEqual(set(response.json()), {"error"})
        self.assertEqual(response.json()["error"]["code"], code)
        self.assertIsInstance(response.json()["error"]["message"], str)
        return response

    def test_exact_public_response_schemas_and_source_content(self):
        source = Path(settings.BASE_DIR).parent / "frontend/src/features/learning/fixtures/html-01.json"
        expected = json.loads(source.read_text(encoding="utf-8"))
        self.mission.validation_rules = {"hidden_case": "private-sentinel"}
        self.mission.save()
        tracks = self.client.get("/api/tracks/").json()["results"]
        self.assertEqual([track["slug"] for track in tracks], list(TRACK_SLUGS))
        self.assertTrue(all(set(track) == TRACK_FIELDS and track["mission_count"] == 7 for track in tracks))
        detail = self.client.get("/api/tracks/html/").json()
        self.assertEqual(set(detail), TRACK_FIELDS | {"lessons", "missions"})
        lessons = self.client.get("/api/lessons/?track=html").json()
        self.assertEqual(set(lessons), {"results"})
        self.assertEqual(lessons["results"], detail["lessons"])
        self.assertEqual(set(lessons["results"][0]), LESSON_SUMMARY)
        lesson = self.client.get(HTML_LESSON).json()
        self.assertEqual(set(lesson), LESSON_SUMMARY | {"track", "content", "missions"})
        self.assertEqual(lesson["content"], expected["lessonContent"])
        self.assertEqual(lesson["missions"], detail["missions"])
        self.assertEqual(set(lesson["missions"][0]), MISSION_SUMMARY)
        self.assertEqual(detail["missions"][0]["id"], "html-01")
        response = self.client.get(HTML_MISSION)
        self.assertEqual(response.json(), expected["mission"])
        self.assertNotContains(response, "private-sentinel")
        self.assertEqual(self.client.get("/api/lessons/?track=css").json(), {"results": []})

    def test_lesson_and_mission_ordering(self):
        for order in (3, 2):
            Lesson.objects.create(
                slug=f"html-lesson-{order}", track=self.html, title="Lesson", objective="Goal",
                content="Text", order=order, is_published=True,
            )
            mission = self.draft_mission(f"html-0{order}", lesson=self.lesson, order=order)
            mission.prerequisites.set(Challenge.objects.filter(mission_id__in=PREREQUISITES[mission.mission_id]))
        Challenge.objects.get(mission_id="html-03").prerequisites.set([Challenge.objects.get(mission_id="html-02")])
        with patch.dict(APPROVED_CHECK_TYPES, {"html-02": "html_structure", "html-03": "html_structure"}), patch("apps.learning.publication.get_validator", return_value=True):
            publish_catalog(missions=["html-03", "html-02"])
            result = self.client.get("/api/tracks/html/").json()
            self.assertEqual([lesson["order"] for lesson in result["lessons"]], [1, 2, 3])
            self.assertEqual([mission["id"] for mission in result["missions"]], ["html-01", "html-02", "html-03"])

    def test_unpublished_graph_never_appears_in_public_lists(self):
        second = self.draft_mission("html-02", lesson=self.lesson)
        second.prerequisites.add(self.mission)
        self.assert_error("/api/challenges/html-02/", 404, "not_found")
        self.assertEqual(len(self.client.get(HTML_LESSON).json()["missions"]), 1)
        with patch.dict(APPROVED_CHECK_TYPES, {"html-02": "html_structure"}), patch("apps.learning.publication.get_validator", return_value=True):
            publish_catalog(missions=["html-02"])
            Challenge.objects.filter(pk=self.mission.pk).update(is_published=False)
            self.assert_error("/api/challenges/html-02/", 404, "not_found")
            self.assertEqual(self.client.get(HTML_LESSON).json()["missions"], [])
        Lesson.objects.filter(pk=self.lesson.pk).update(is_published=False)
        self.assert_error(HTML_LESSON, 404, "not_found")
        self.assertEqual(self.client.get("/api/tracks/html/").json()["lessons"], [])
        Track.objects.filter(pk=self.html.pk).update(is_published=False)
        self.assert_error("/api/tracks/html/", 404, "not_found")
        self.assertEqual(self.client.get("/api/lessons/?track=html").json(), {"results": []})

    def test_final_mission_requires_all_four_tracks_and_has_its_own_schema(self):
        missions = {"html-01": self.mission}
        lessons = {"html": self.lesson}
        for track in Track.objects.exclude(slug="html"):
            lessons[track.slug] = Lesson.objects.create(
                slug=f"{track.slug}-lesson", track=track, title="Lesson", objective="Goal",
                content="Text", order=1, is_published=True,
            )
        for mission_id in PREREQUISITES:
            if mission_id in ("html-01", FINAL_MISSION):
                continue
            slug, _, order = mission_id.partition("-")
            missions[mission_id] = self.draft_mission(mission_id, lesson=lessons[slug], order=int(order))
        final = self.draft_mission(FINAL_MISSION, order=29)
        missions[FINAL_MISSION] = final
        for mission_id, requirements in PREREQUISITES.items():
            missions[mission_id].prerequisites.set([missions[item] for item in requirements])
        with self.assertRaisesMessage(ValidationError, "must relate to all four tracks"):
            publish_catalog(missions=[FINAL_MISSION])
        final.related_tracks.set(Track.objects.all())
        self.assert_error("/api/challenges/final-01/", 404, "not_found")
        with patch.dict(APPROVED_CHECK_TYPES, {**dict.fromkeys(missions, "html_structure"), FINAL_MISSION: 'final_composite'}), patch("apps.learning.publication.get_validator", return_value=True):
            publish_catalog(missions=missions)
            result = self.client.get("/api/challenges/final-01/").json()
            self.assertEqual(set(result), set(self.client.get(HTML_MISSION).json()) | {"related_tracks"})
            self.assertEqual(result["id"], FINAL_MISSION)
            self.assertIsNone(result["track"])
            self.assertIsNone(result["lesson"])
            self.assertEqual(result["order"], 29)
            self.assertEqual(result["related_tracks"], list(TRACK_SLUGS))
            self.assertEqual(result["prerequisites"], sorted(PREREQUISITES[FINAL_MISSION]))
            self.assertEqual(len(self.client.get("/api/tracks/html/").json()["missions"]), 7)

    def test_bad_queries_and_paths_are_sanitized(self):
        for query in ("", "?track=", "?track=HTML", "?track=html&track=html", "?track=html&extra=1", "?track=" + "a" * 1024):
            with self.subTest(query=query):
                self.assert_error("/api/lessons/" + query, 400, "invalid_input")
        for path in (
            "/api/tracks", "/api/tracks/HTML/", "/api/tracks/missing/",
            "/api/lessons/missing/", "/api/lessons/" + "a" * 65 + "/",
            "/api/lessons/%3Cbad%3E/", "/api/challenges/not-a-mission/",
            "/api/challenges/html-02/", "/api/challenges/final-01/",
            "/api/tracks/html/challenges/html-01/", "/api/",
        ):
            with self.subTest(path=path):
                response = self.assert_error(path, 404, "not_found")
                self.assertNotContains(response, "<bad>", status_code=404)

    def test_read_only_methods_and_existing_health(self):
        client = Client(enforce_csrf_checks=True)
        for url in ("/api/tracks/", "/api/tracks/html/", "/api/lessons/?track=html", HTML_LESSON, HTML_MISSION):
            self.assertEqual(client.head(url).status_code, 200)
            for method in ("post", "put", "patch", "delete", "options"):
                with self.subTest(url=url, method=method):
                    response = getattr(client, method)(url)
                    self.assertEqual(response.status_code, 405)
                    self.assertEqual(response.json()["error"]["code"], "method_not_allowed")
                    self.assertEqual(response.headers["Allow"], "GET, HEAD")
        response = client.get("/api/health/")
        self.assertEqual(response.json(), {"status": "ok"})
        self.assertEqual(client.post("/api/health/").status_code, 403)
        self.assertEqual(Client().post("/api/health/").status_code, 405)

    def test_catalog_rate_limit_uses_direct_peer_and_preserves_retry_after(self):
        remote = "192.0.2.12"
        with patch.object(CatalogThrottle, "rate", "2/min"):
            for url in ("/api/tracks/", HTML_LESSON):
                self.assertEqual(self.client.get(url, REMOTE_ADDR=remote).status_code, 200)
            response = self.client.get(HTML_MISSION, REMOTE_ADDR=remote, HTTP_X_FORWARDED_FOR="192.0.2.99")
            self.assertEqual(response.status_code, 429)
            self.assertEqual(response.json()["error"]["code"], "rate_limited")
            self.assertGreater(int(response.headers["Retry-After"]), 0)
            self.assertEqual(self.client.get("/api/health/", REMOTE_ADDR=remote).status_code, 200)

    @override_settings(DEBUG=True, ALLOWED_HOSTS=["testserver"])
    def test_json_errors_in_debug_and_no_cross_origin_headers(self):
        with patch("apps.learning.views.public_missions", side_effect=RuntimeError("private-sentinel")), patch(
            "apps.learning.views.logger"
        ) as logger:
            response = self.assert_error(HTML_MISSION, 500, "internal_error")
            self.assertNotContains(response, "private-sentinel", status_code=500)
            logger.error.assert_called_once_with("Unhandled catalog API exception: %s", "RuntimeError")
        response = self.client.get(HTML_MISSION, HTTP_HOST="untrusted.example")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "invalid_input")
        self.assertNotContains(response, "untrusted.example", status_code=400)
        response = self.client.get(HTML_MISSION, HTTP_ORIGIN="https://untrusted.example")
        self.assertNotIn("Access-Control-Allow-Origin", response.headers)
        response = self.client.get(HTML_MISSION, HTTP_ACCEPT="text/html")
        self.assertEqual(response.status_code, 406)
        self.assertEqual(response.json()["error"]["code"], "not_acceptable")

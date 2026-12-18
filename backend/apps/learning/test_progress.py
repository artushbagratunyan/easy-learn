import json
import hashlib
import uuid
from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.contrib.sessions.models import Session
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import OperationalError
from django.test import Client, SimpleTestCase, TestCase, override_settings
from django.utils import timezone

from .html_check import check_headings, check_lists
from .models import Attempt, AttemptReplay, Challenge, CheckRateWindow, GuestActor, Lesson, MissionCompletion
from .progress import GUEST_COOKIE, purge_progress
from .publication import public_missions
from .validators import VALIDATORS

SOLUTIONS = {
    "html-01": '<p>Добро пожаловать на остров!</p>',
    "html-02": '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
    "html-03": '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
}


def seed():
    call_command("seed_learning_catalog", stdout=StringIO())
    call_command("publish_wave31", stdout=StringIO())


class RubricTests(SimpleTestCase):
    def test_reference_entities_case_and_comments(self):
        for mission, validator in (("html-02", check_headings), ("html-03", check_lists)):
            source = SOLUTIONS[mission]
            for variant in (source, source.replace("<", "\n<").replace("><", "> <!-- note --> <"),
                            source.replace("h1", "H1").replace("li>", "LI>"),
                            source.replace(" ", "&nbsp;").replace("а", "&#1072;")):
                with self.subTest(mission=mission, variant=variant):
                    self.assertEqual(validator(variant), [])

    def test_rejects_rubric_errors_and_html_repairs(self):
        h = SOLUTIONS["html-02"]
        l = SOLUTIONS["html-03"]
        for source in (h.replace("h1", "p"), h.replace("h2", "h1"), h.replace("</h1>", "").replace("</h2>", "</h2></h1>"),
                       h.replace("</p>", ""), h.replace("Island", "island"), h + "extra", h + "<p>extra</p>"):
            self.assertTrue(check_headings(source), source)
        for source in (l.replace("ul", "ol"), l.replace("ol", "ul"), l.replace("li>", "p>"), l.replace("</li>", "", 1),
                       l.replace("</ul>", ""), l.replace("</ol>", ""), l.replace("</ul>", "<li>extra</li></ul>"),
                       l.replace("<li>Карта</li><li>Фонарь</li>", "<li>Фонарь</li><li>Карта</li>"),
                       l.replace("<li>Карта</li>", "<li><ul><li>Карта</li></ul></li>"), l + "<li>extra</li>"):
            self.assertTrue(check_lists(source), source)
        for validator, source in ((check_headings, h), (check_lists, l)):
            for invalid in (source.replace("<h1>", '<h1 onclick="alert(1)">'), source + '<script>bad()</script>',
                            source + '<svg/>', source + '<math/>', source + '<iframe></iframe>',
                            '<html><body>' + source + '</body></html>', source + '<img src="//evil.invalid">',
                            '<h1>' * 150, '<h1>x</h1>' * 150, source.replace('</h1>', '</h2>')):
                self.assertTrue(validator(invalid))


class PublicationTests(TestCase):
    def test_repeatable_upgrade_preserves_baseline_and_exact_payload(self):
        call_command("seed_learning_catalog", stdout=StringIO())
        old = Challenge.objects.get(mission_id="html-01")
        lesson = old.lesson
        call_command("publish_wave31", dry_run=True, stdout=StringIO())
        self.assertEqual(Challenge.objects.count(), 1)
        call_command("publish_wave31", stdout=StringIO())
        call_command("publish_wave31", stdout=StringIO())
        call_command("seed_learning_catalog", stdout=StringIO())
        self.assertEqual([m.mission_id for m in public_missions()], list(SOLUTIONS))
        self.assertEqual(Challenge.objects.get(mission_id="html-01").pk, old.pk)
        self.assertTrue(Lesson.objects.get(pk=lesson.pk).content.startswith(lesson.content + "\n\n"))
        from .wave31_content import approved_payloads
        for payload in approved_payloads():
            self.assertEqual(self.client.get(f"/api/challenges/{payload['mission']['id']}/").json(), payload["mission"])

    def test_missing_validator_or_changed_draft_rolls_back(self):
        call_command("seed_learning_catalog", stdout=StringIO())
        with patch.dict(VALIDATORS, {("html-03", 1): None}):
            with self.assertRaises(CommandError):
                call_command("publish_wave31", stdout=StringIO())
        self.assertEqual(Challenge.objects.count(), 1)
        call_command("publish_wave31", stdout=StringIO())
        Challenge.objects.filter(mission_id="html-02").update(title="Owner edit")
        with self.assertRaises(CommandError):
            call_command("publish_wave31", stdout=StringIO())
        self.assertEqual(Challenge.objects.get(mission_id="html-02").title, "Owner edit")


@override_settings(SECURE_SSL_REDIRECT=False)
class ProgressTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        seed()

    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get("/api/csrf/").json()["csrf_token"]

    def start(self, client=None, token=None):
        return (client or self.client).post("/api/guest-session/", {}, content_type="application/json", HTTP_X_CSRFTOKEN=token or self.token)

    def attempt(self, mission="html-01", key=None, code=None, version=None, **kwargs):
        return self.client.post(f"/api/challenges/{mission}/attempts/",
                                {"content_version": version if version is not None else (2 if mission == "html-01" else 1),
                                 "code": SOLUTIONS.get(mission, "x") if code is None else code},
                                content_type="application/json", HTTP_X_CSRFTOKEN=self.token,
                                HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()), **kwargs)

    def error(self, response, status, code):
        self.assertEqual(response.status_code, status)
        self.assertEqual(response.json()["error"]["code"], code)
        self.assertIn("no-store", response.headers["Cache-Control"])

    def test_explicit_guest_repeat_cookie_and_isolation(self):
        self.error(self.client.get("/api/progress/"), 401, "guest_session_required")
        self.assertEqual(GuestActor.objects.count(), 0)
        with override_settings(SESSION_COOKIE_SECURE=True):
            response = self.start()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.json()), {"actor", "expires_at"})
        cookie = response.cookies[GUEST_COOKIE]
        self.assertTrue(cookie["httponly"] and cookie["secure"])
        self.assertEqual(cookie["samesite"], "Lax")
        self.assertEqual(self.start().status_code, 200)
        self.assertEqual(GuestActor.objects.count(), 1)
        self.assertEqual(self.attempt().status_code, 201)
        self.error(self.client.get("/api/progress/?actor_id=other"), 400, "invalid_input")
        stranger = Client(enforce_csrf_checks=True)
        token = stranger.get("/api/csrf/").json()["csrf_token"]
        self.assertEqual(self.start(stranger, token).status_code, 201)
        self.assertEqual(stranger.get("/api/progress/").json()["worlds"][0]["completed"], 0)
        self.assertEqual(self.client.get("/api/progress/").json()["worlds"][0]["completed"], 1)

    def test_csrf_origin_body_and_version_fail_closed(self):
        self.error(self.client.get("/api/guest-session/"), 405, "method_not_allowed")
        self.error(self.client.post("/api/guest-session/", "wrong", content_type="text/plain"), 415, "unsupported_media_type")
        self.error(self.client.post("/api/guest-session/", {}, content_type="application/json"), 403, "forbidden")
        self.error(self.client.post("/api/guest-session/", {}, content_type="application/json", HTTP_X_CSRFTOKEN=self.token,
                                    HTTP_ORIGIN="https://evil.invalid"), 403, "forbidden")
        self.assertEqual(self.start().status_code, 201)
        self.error(self.attempt(HTTP_ORIGIN="https://evil.invalid"), 403, "forbidden")
        self.error(self.attempt(version=1), 409, "content_version_conflict")
        self.error(self.attempt("html-04"), 404, "not_found")
        self.error(self.attempt("html-02"), 403, "mission_locked")
        self.error(self.attempt(code="я" * 16385), 413, "request_too_large")
        self.error(self.attempt(code=" "), 400, "invalid_input")
        self.error(self.client.post("/api/challenges/html-01/attempts/", b"x" * 65537,
                                    content_type="application/json", HTTP_X_CSRFTOKEN=self.token,
                                    HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4())), 413, "request_too_large")
        self.error(self.client.post("/api/challenges/html-01/attempts/", {}, content_type="application/json",
                                    HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4())), 403, "forbidden")
        for extra in ({"actor_id": str(uuid.uuid4())}, {"passed": True}, {"owner": "other"}):
            response = self.client.post("/api/challenges/html-01/attempts/", {"code": SOLUTIONS["html-01"], "content_version": 2, **extra},
                                        content_type="application/json", HTTP_X_CSRFTOKEN=self.token, HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()))
            self.error(response, 400, "invalid_input")
        self.assertFalse(Attempt.objects.exists())

    def test_completion_requires_matching_successful_attempt(self):
        self.start()
        self.attempt(code="<p>wrong</p>")
        failed = Attempt.objects.get()
        with self.assertRaises(ValidationError):
            MissionCompletion.objects.create(actor=failed.actor, mission_id=failed.mission_id, content_version=2, attempt=failed)
        self.attempt()
        success = Attempt.objects.get(passed=True)
        stranger = Client(enforce_csrf_checks=True)
        token = stranger.get("/api/csrf/").json()["csrf_token"]
        self.start(stranger, token)
        other = GuestActor.objects.exclude(pk=success.actor_id).get()
        for fields in ({"actor": other, "mission_id": success.mission_id, "content_version": 2},
                       {"actor": success.actor, "mission_id": "html-02", "content_version": 2},
                       {"actor": success.actor, "mission_id": success.mission_id, "content_version": 1}):
            with self.assertRaises(ValidationError):
                MissionCompletion.objects.create(attempt=success, **fields)
        self.assertEqual(MissionCompletion.objects.count(), 1)

    def test_three_missions_reload_version_and_failed_attempt(self):
        self.start()
        source = "<p>sentinel</p>"
        failed = self.attempt(code=source).json()
        self.assertFalse(failed["passed"])
        self.assertIsNone(failed["completion"])
        self.assertNotIn("sentinel", json.dumps(failed))
        stored = Attempt.objects.get()
        self.assertEqual(stored.code_digest, hashlib.sha256(source.encode("utf-8")).hexdigest())
        self.assertNotIn("sentinel", json.dumps(stored.feedback))
        self.assertNotIn("sentinel", json.dumps(AttemptReplay.objects.get().response))
        for index, mission in enumerate(SOLUTIONS, 1):
            response = self.attempt(mission)
            self.assertEqual(response.status_code, 201, response.content)
            result = response.json()
            self.assertTrue(result["passed"])
            self.assertEqual(result["world_progress"]["completed"], index)
            self.assertEqual(result["world_progress"]["next_mission_id"], f"html-0{index+1}" if index < 3 else None)
        self.assertEqual(MissionCompletion.objects.count(), 3)
        self.assertEqual([m["state"] for m in self.client.get("/api/progress/").json()["missions"]], ["completed"] * 3)
        Challenge.objects.filter(mission_id="html-01").update(content_version=3)
        self.assertEqual(self.client.get("/api/progress/").json()["missions"], [])
        self.assertEqual(MissionCompletion.objects.count(), 3)
        with patch.dict(VALIDATORS, {("html-01", 3): VALIDATORS[("html-01", 2)]}):
            snapshot = self.client.get("/api/progress/").json()
            self.assertEqual([m["state"] for m in snapshot["missions"]], ["available", "locked", "locked"])
            self.error(self.attempt(version=2), 409, "content_version_conflict")
            self.error(self.attempt("html-03"), 403, "mission_locked")

    def test_replay_identity_and_exact_24_hour_boundary(self):
        self.start()
        key = uuid.uuid4()
        first = self.attempt(key=key)
        self.assertEqual(first.status_code, 201)
        replay = self.attempt(key=key)
        self.assertEqual(replay.status_code, 200)
        self.assertEqual(replay.json(), first.json())
        self.error(self.attempt(key=key, code=SOLUTIONS["html-01"] + " "), 409, "idempotency_conflict")
        self.error(self.attempt(key=key, version=1), 409, "idempotency_conflict")
        self.error(self.client.post("/api/challenges/html-01/attempts/", b"invalid",
                                    content_type="application/json", HTTP_X_CSRFTOKEN=self.token,
                                    HTTP_IDEMPOTENCY_KEY=str(key)), 409, "idempotency_conflict")
        record = MissionCompletion.objects.get()
        end = AttemptReplay.objects.get().expires_at
        purge_progress(end - timedelta(microseconds=1))
        self.assertEqual(AttemptReplay.objects.count(), 1)
        purge_progress(end)
        self.assertEqual(AttemptReplay.objects.count(), 0)
        second = self.attempt(key=key)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(second.json()["completion"], {"id": str(record.id), "created": False})
        self.assertEqual(Attempt.objects.count(), 2)
        self.assertEqual(MissionCompletion.objects.get().completed_at, record.completed_at)
        self.assertEqual(self.attempt("html-02", key=key).status_code, 201)  # endpoint scope

    def test_rollback_including_cache_and_retry_after_failure(self):
        self.start()
        key = uuid.uuid4()
        with patch("apps.learning.progress.AttemptReplay.objects.create", side_effect=OperationalError("synthetic")):
            self.error(self.attempt(key=key), 503, "progress_unavailable")
        self.assertEqual(Attempt.objects.count(), 0)
        self.assertEqual(MissionCompletion.objects.count(), 0)
        self.assertEqual(AttemptReplay.objects.count(), 0)
        self.assertEqual(self.attempt(key=key).status_code, 201)

    def test_attempt_purge_keeps_minimal_provenance_at_boundary(self):
        self.start()
        self.attempt()
        now = timezone.now()
        cutoff = now - timedelta(days=90)
        Attempt.objects.update(created_at=cutoff + timedelta(microseconds=1))
        record = MissionCompletion.objects.get()
        purge_progress(now)
        self.assertEqual(Attempt.objects.count(), 1)
        purge_progress(now + timedelta(microseconds=1))
        purge_progress(now + timedelta(microseconds=1))
        record.refresh_from_db()
        self.assertIsNone(record.attempt_id)
        self.assertEqual(record.provenance_kind, "validated_attempt")
        self.assertEqual(Attempt.objects.count(), 0)
        self.assertEqual(set(f.name for f in MissionCompletion._meta.fields), {"id", "actor", "mission_id", "content_version", "completed_at", "provenance_kind", "attempt"})
        self.assertEqual(self.client.get("/api/progress/").json()["missions"][1]["state"], "available")

    def test_guest_idle_absolute_expiration_and_purge(self):
        self.start()
        self.attempt()
        actor = GuestActor.objects.get()
        boundary = actor.expires_at
        with patch("apps.learning.progress.timezone.now", return_value=boundary - timedelta(microseconds=1)):
            self.assertEqual(self.client.get("/api/progress/").status_code, 200)
        actor.refresh_from_db()
        self.assertGreater(actor.expires_at, boundary)
        GuestActor.objects.filter(pk=actor.pk).update(created_at=timezone.now() - timedelta(days=90))
        self.error(self.client.get("/api/progress/"), 401, "guest_session_required")
        purge_progress()
        self.assertFalse(GuestActor.objects.exists())
        self.assertFalse(Session.objects.filter(pk=actor.session_id).exists())
        self.assertFalse(MissionCompletion.objects.exists())
        self.assertFalse(Attempt.objects.exists())
        self.assertFalse(AttemptReplay.objects.exists())
        self.assertEqual(self.start().status_code, 201)
        new_actor = GuestActor.objects.get()
        with patch("apps.learning.progress.timezone.now", return_value=new_actor.expires_at):
            self.error(self.client.get("/api/progress/"), 401, "guest_session_required")
            purge_progress()
        self.assertFalse(GuestActor.objects.exists())

    def test_absolute_limit_caps_renewal_even_with_continuous_activity(self):
        self.start()
        actor = GuestActor.objects.get()
        now = timezone.now()
        GuestActor.objects.filter(pk=actor.pk).update(created_at=now - timedelta(days=90) + timedelta(microseconds=1))
        with patch("apps.learning.progress.timezone.now", return_value=now):
            self.assertEqual(self.client.get("/api/progress/").status_code, 200)
        actor.refresh_from_db()
        self.assertEqual(actor.expires_at, now + timedelta(microseconds=1))
        with patch("apps.learning.progress.timezone.now", return_value=actor.expires_at):
            self.error(self.client.get("/api/progress/"), 401, "guest_session_required")
            purge_progress()
        self.assertFalse(GuestActor.objects.exists())

    def test_rate_limit_does_not_bind_key(self):
        self.start()
        for _ in range(10):
            self.assertEqual(self.attempt().status_code, 201)
        key = uuid.uuid4()
        denied = self.attempt(key=key)
        self.error(denied, 429, "rate_limited")
        self.assertIn("Retry-After", denied)
        self.assertFalse(AttemptReplay.objects.filter(key=key).exists())
        CheckRateWindow.objects.all().delete()
        self.assertEqual(self.attempt(key=key).status_code, 201)
        self.assertEqual(MissionCompletion.objects.count(), 1)

    def test_guest_and_read_limits_are_independent_of_attempt_budget(self):
        self.assertEqual(self.start().status_code, 201)
        for _ in range(9):
            self.assertEqual(self.start().status_code, 200)
        self.error(self.start(), 429, "rate_limited")
        self.assertEqual(GuestActor.objects.count(), 1)
        self.assertEqual(self.attempt().status_code, 201)
        for _ in range(120):
            self.assertEqual(self.client.get("/api/progress/").status_code, 200)
        self.error(self.client.get("/api/progress/"), 429, "rate_limited")
        self.assertEqual(self.attempt().status_code, 201)

    def test_active_guest_resigned_during_planned_rotation(self):
        with override_settings(SECRET_KEY="original-test-key"):
            self.start()
            self.attempt()
        with override_settings(SECRET_KEY="replacement-test-key", SECRET_KEY_FALLBACKS=["original-test-key"]):
            self.assertEqual(self.client.get("/api/progress/").status_code, 200)
        with override_settings(SECRET_KEY="replacement-test-key", SECRET_KEY_FALLBACKS=[]):
            self.assertEqual(self.client.get("/api/progress/").json()["worlds"][0]["completed"], 1)

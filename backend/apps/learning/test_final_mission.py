import json
from io import StringIO
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client, SimpleTestCase, TestCase

from .final_check import check_final
from .models import Attempt, AttemptReplay, Challenge, CheckRateWindow, GuestActor, MissionCompletion
from .publication import public_missions
from .registry import PREREQUISITES
from .validators import VALIDATORS

ROOT = Path(settings.BASE_DIR).parent
BUNDLE = json.loads((ROOT / 'docs/learning/final-07/final-01-v1.proposal.json').read_text('utf-8'))
REFERENCES = {k: v['reference_solution'] for k, v in BUNDLE['parts'].items()}
STARTER = {k: v['starter_code'] for k, v in BUNDLE['parts'].items()}
COMMANDS = ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html_island',
            'publish_css_kingdom', 'publish_javascript_city', 'publish_python_universe')


def command(name, **options):
    call_command(name, stdout=StringIO(), **options)


def encoded(parts):
    return json.dumps(parts, ensure_ascii=False, separators=(',', ':'))


class FinalValidatorTests(SimpleTestCase):
    def test_all_reference_parts_and_each_independent_failure(self):
        self.assertEqual(check_final(encoded(REFERENCES)), [])
        self.assertEqual(len(check_final(encoded(STARTER))), 4)
        for name in REFERENCES:
            with self.subTest(name=name):
                errors = check_final(encoded({**REFERENCES, name: STARTER[name]}))
                self.assertEqual(len(errors), 1)
                self.assertTrue(errors[0]['criterion'].startswith(name + '.'))

    def test_envelope_is_strict_and_checks_never_receive_bad_data(self):
        for raw in ('[]', '{}', 'null', '{', encoded({**REFERENCES, 'extra': ''}),
                    encoded({**REFERENCES, 'python': None}), encoded({**REFERENCES, 'html': ' '}),
                    encoded(REFERENCES)[:-1] + ',"html":"duplicate"}', '[' * 1100):
            with self.subTest(raw=raw[:20]), patch('apps.learning.final_check.check_document') as check:
                self.assertEqual(check_final(raw)[0]['criterion'], 'envelope')
                check.assert_not_called()
        for raw in (encoded({**REFERENCES, 'javascript': 'x' * 8193}),
                    encoded({**REFERENCES, 'python': '🐍' * 2049}), 'x' * 32769):
            self.assertEqual(check_final(raw)[0]['criterion'], 'limit')

    def test_aggregate_deadline_fails_before_next_validator_and_after_last(self):
        with patch('apps.learning.final_check.perf_counter', side_effect=[0, .5]):
            self.assertEqual(check_final(encoded(REFERENCES))[0]['criterion'], 'limit')

    def test_exact_aggregate_code_boundary(self):
        source = encoded(REFERENCES)
        source += ' ' * (32768 - len(source.encode('utf-8')))
        self.assertEqual(check_final(source), [])
        self.assertEqual(check_final(source + ' ')[0]['criterion'], 'limit')
        with patch('apps.learning.final_check.perf_counter', side_effect=[0, 0, 0, 0, 0, .5]):
            self.assertEqual(check_final(encoded(REFERENCES))[0]['criterion'], 'limit')


class FinalPublicationTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for name in COMMANDS:
            command(name)

    def test_real_publication_dry_repeat_and_every_old_publisher_preserves_progress(self):
        self.client.post('/api/guest-session/', '{}', content_type='application/json')
        actor = GuestActor.objects.get()
        for c in public_missions():
            a = Attempt.objects.create(actor=actor, mission_id=c.mission_id, content_version=c.content_version,
                                       passed=True, feedback=[], code_digest='a' * 64)
            MissionCompletion.objects.create(actor=actor, mission_id=c.mission_id, content_version=c.content_version, attempt=a)
        before = [list(m.objects.order_by('pk').values()) for m in (Attempt, MissionCompletion, AttemptReplay)]
        old = list(Challenge.objects.order_by('pk').values())
        command('publish_final_mission', dry_run=True)
        self.assertEqual(list(Challenge.objects.order_by('pk').values()), old)
        command('publish_final_mission')
        self.assertEqual(len(public_missions()), 29)
        final = Challenge.objects.get(mission_id='final-01')
        self.assertIsNone(final.lesson_id)
        self.assertEqual(set(final.related_tracks.values_list('slug', flat=True)), set(REFERENCES))
        after = list(Challenge.objects.order_by('pk').values())
        for name in (*COMMANDS, 'publish_final_mission', 'publish_final_mission'):
            command(name)
        self.assertEqual(list(Challenge.objects.order_by('pk').values()), after)
        self.assertEqual([list(m.objects.order_by('pk').values()) for m in (Attempt, MissionCompletion, AttemptReplay)], before)

    def test_missing_dependency_validator_or_drift_rolls_back(self):
        Challenge.objects.filter(mission_id='python-07').update(is_published=False)
        with self.assertRaises(CommandError):
            command('publish_final_mission')
        self.assertFalse(Challenge.objects.filter(mission_id='final-01').exists())
        Challenge.objects.filter(mission_id='python-07').update(is_published=True)
        with patch.dict(VALIDATORS, {('final-01', 1): None}), self.assertRaises(CommandError):
            command('publish_final_mission')
        self.assertFalse(Challenge.objects.filter(mission_id='final-01').exists())
        command('publish_final_mission')
        c = Challenge.objects.get(mission_id='final-01')
        c.prerequisites.remove(Challenge.objects.get(mission_id='css-07'))
        before = list(Challenge.objects.values())
        with self.assertRaises(CommandError):
            command('publish_final_mission')
        self.assertEqual(list(Challenge.objects.values()), before)
        c.prerequisites.add(Challenge.objects.get(mission_id='css-07'))
        c.title = 'drift'; c.save(update_fields=['title'])
        with self.assertRaises(CommandError):
            command('publish_final_mission')


class FinalProgressTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for name in (*COMMANDS, 'publish_final_mission'):
            command(name)

    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get('/api/csrf/').json()['csrf_token']
        self.client.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=self.token)
        self.actor = GuestActor.objects.get()
        self.codes = encoded(REFERENCES)
        for c in public_missions():
            if c.mission_id != 'final-01':
                self.complete(c.mission_id, c.content_version)

    def complete(self, name, version):
        attempt = Attempt.objects.create(actor=self.actor, mission_id=name, content_version=version,
                                         passed=True, feedback=[], code_digest='a' * 64)
        return MissionCompletion.objects.create(actor=self.actor, mission_id=name, content_version=version, attempt=attempt)

    def post(self, code=None, version=1, key=None, **extra):
        return self.client.post('/api/challenges/final-01/attempts/',
            json.dumps(dict(code=self.codes if code is None else code, content_version=version, **extra)),
            content_type='application/json', HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='http://testserver',
            HTTP_IDEMPOTENCY_KEY=key or str(uuid4()))

    def test_each_of_28_is_mandatory_even_when_all_four_sevens_completed(self):
        for name in set(PREREQUISITES) - {'final-01'}:
            with self.subTest(name=name):
                c = MissionCompletion.objects.get(actor=self.actor, mission_id=name)
                version = c.content_version
                c.delete()
                self.assertEqual(self.post().status_code, 403)
                self.complete(name, version)
        self.assertFalse(MissionCompletion.objects.filter(mission_id='final-01').exists())

    def test_one_attempt_completion_reload_retry_replay_failed_retry_preserves_old_progress(self):
        old = list(MissionCompletion.objects.order_by('pk').values())
        key = str(uuid4())
        response = self.post(key=key)
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertTrue(data['passed'])
        self.assertEqual(data['world_progress'], dict(track=None, completed=1, published_total=1, next_mission_id=None))
        self.assertEqual(self.post(key=key).json(), data)
        self.assertEqual(Attempt.objects.filter(mission_id='final-01').count(), 1)
        self.assertEqual(self.post(code=self.codes + ' ', key=key).status_code, 409)
        self.assertFalse(self.post(code=encoded(STARTER)).json()['passed'])
        self.assertTrue(self.post().json()['passed'])
        self.assertEqual(MissionCompletion.objects.filter(mission_id='final-01').count(), 1)
        self.assertEqual(list(MissionCompletion.objects.exclude(mission_id='final-01').order_by('pk').values()), old)
        snapshot = self.client.get('/api/progress/').json()
        self.assertEqual(len(snapshot['missions']), 29)
        self.assertTrue(all(m['state'] == 'completed' for m in snapshot['missions']))
        for m in (Attempt, AttemptReplay):
            self.assertNotIn('plan_trip', json.dumps(list(m.objects.values()), default=str))

    def test_forged_fields_version_foreign_guest_csrf_origin_and_limits(self):
        self.assertEqual(self.post(passed=True).status_code, 400)
        self.assertEqual(self.post(version=2).status_code, 409)
        self.assertEqual(self.post(code='x' * 32769).status_code, 413)
        self.assertFalse(self.post(code=encoded({**REFERENCES, 'python': 'pass'})).json()['passed'])
        other = Client(enforce_csrf_checks=True)
        token = other.get('/api/csrf/').json()['csrf_token']
        other.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=token)
        for opts, status in (({}, 403), ({'HTTP_X_CSRFTOKEN': token}, 403),
                ({'HTTP_X_CSRFTOKEN': self.token, 'HTTP_ORIGIN': 'https://evil.invalid'}, 403)):
            r = self.client.post('/api/challenges/final-01/attempts/', json.dumps(dict(code=self.codes, content_version=1)),
                content_type='application/json', HTTP_IDEMPOTENCY_KEY=str(uuid4()), **opts)
            self.assertEqual(r.status_code, status)
        self.assertFalse(MissionCompletion.objects.filter(mission_id='final-01').exists())
        self.assertEqual(other.post('/api/challenges/final-01/attempts/', json.dumps(dict(code=self.codes, content_version=1)),
            content_type='application/json', HTTP_X_CSRFTOKEN=token, HTTP_IDEMPOTENCY_KEY=str(uuid4())).status_code, 403)

    def test_exact_http_body_boundary_and_no_completion_after_deadline_failure(self):
        body = json.dumps(dict(code=self.codes, content_version=1), ensure_ascii=False)
        body += ' ' * (65536 - len(body.encode('utf-8')))
        for raw, status in ((body + ' ', 413), (body, 201)):
            response = self.client.post('/api/challenges/final-01/attempts/', raw, content_type='application/json',
                HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='http://testserver', HTTP_IDEMPOTENCY_KEY=str(uuid4()))
            self.assertEqual(response.status_code, status)
        MissionCompletion.objects.filter(mission_id='final-01').delete()
        with patch('apps.learning.final_check.perf_counter', side_effect=[0, .5]):
            self.assertFalse(self.post().json()['passed'])
        self.assertFalse(MissionCompletion.objects.filter(mission_id='final-01').exists())

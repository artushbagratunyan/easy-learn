import json
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import uuid

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client, SimpleTestCase, TestCase

from .html04_content import approved_html04
from .html_island_check import check_media_links, normalize
from .models import Attempt, Challenge, CheckRateWindow, Lesson, MissionCompletion
from .publication import public_missions
from .test_progress import SOLUTIONS
from .validators import VALIDATORS

CASES = json.loads((Path(settings.BASE_DIR).parent / 'docs/learning/final-03/html-04-cases.json').read_text('utf-8'))
REFERENCE = next(case['code'] for case in CASES if case['id'] == 'P01')


def command(name, **options):
    call_command(name, stdout=StringIO(), **options)


class MediaRubricTests(SimpleTestCase):
    def test_P01_P06_and_N01_N16_corpus(self):
        for case in CASES:
            with self.subTest(case=case['id']):
                feedback = check_media_links(case['code'])
                self.assertEqual(not feedback, case['passed'])
                if feedback and case['criterion']:
                    self.assertEqual(feedback[0]['criterion'], case['criterion'])

    def test_unicode_entities_and_html5_unquoted_values(self):
        self.assertEqual(normalize(' e\u0301\u2009  x '), 'é x')
        self.assertEqual(check_media_links(REFERENCE.replace('Карта', '&#1050;арта')), [])
        self.assertEqual(check_media_links(REFERENCE.replace('href="/worlds/html"', 'href=/worlds/html')), [])
        for code in ('<h1>' * 8 + REFERENCE, '<h1>x</h1>' * 129, REFERENCE + '\x00',
                     REFERENCE.replace('src=', 'src="x" SRC='), REFERENCE + '</img>',
                     REFERENCE.replace('<h1>', '<h1/>')):
            self.assertTrue(check_media_links(code))


class Html04PublicationTests(TestCase):
    def setUp(self):
        command('seed_learning_catalog')
        command('publish_wave31')
        command('publish_intro_missions')

    def snapshot(self):
        return (list(Challenge.objects.order_by('pk').values()), list(Lesson.objects.order_by('pk').values()),
                list(Challenge.prerequisites.through.objects.order_by('pk').values()),
                list(Challenge.related_tracks.through.objects.order_by('pk').values()))

    def test_dry_run_creates_nothing_and_repeat_preserves_all_prior_records(self):
        old = self.snapshot()
        command('publish_html04', dry_run=True)
        self.assertEqual(self.snapshot(), old)
        command('publish_html04')
        baseline = self.snapshot()
        for name in ('publish_html04', 'seed_learning_catalog', 'publish_wave31', 'publish_intro_missions'):
            command(name)
            self.assertEqual(self.snapshot(), baseline, name)
        command('publish_html04', dry_run=True)
        self.assertEqual(self.snapshot(), baseline)
        self.assertEqual(len(public_missions()), 7)
        self.assertEqual(self.client.get('/api/challenges/html-04/').json(), approved_html04()['mission'])

    def test_baseline_or_existing_rules_and_relationship_drift_refuse_without_writes(self):
        command('publish_html04')
        mission = Challenge.objects.get(mission_id='html-04')
        for field, value in [('title', 'Owner edit'), ('validation_rules', {'custom': True})]:
            original = getattr(mission, field)
            Challenge.objects.filter(pk=mission.pk).update(**{field: value})
            before = self.snapshot()
            with self.assertRaises(CommandError):
                command('publish_html04')
            self.assertEqual(self.snapshot(), before)
            Challenge.objects.filter(pk=mission.pk).update(**{field: original})
        mission.prerequisites.clear()
        before = self.snapshot()
        with self.assertRaises(CommandError):
            command('publish_html04')
        self.assertEqual(self.snapshot(), before)

    def test_missing_validator_or_payload_rolls_back_new_challenge_and_chapter(self):
        before = self.snapshot()
        with patch.dict(VALIDATORS, {('html-04', 1): None}):
            with self.assertRaises(CommandError):
                command('publish_html04')
        self.assertEqual(self.snapshot(), before)
        first = Challenge.objects.get(mission_id='html-03')
        Challenge.objects.filter(pk=first.pk).update(title='Owner edit')
        changed = self.snapshot()
        with self.assertRaises(CommandError):
            command('publish_html04')
        self.assertEqual(self.snapshot(), changed)


class Html04AttemptTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html04'):
            command(name)
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get('/api/csrf/').json()['csrf_token']
        self.assertEqual(self.post('/api/guest-session/', {}).status_code, 201)

    def post(self, path, body, key=None, origin='http://testserver'):
        return self.client.post(path, json.dumps(body, ensure_ascii=False), content_type='application/json',
                                HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN=origin,
                                HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()))

    def attempt(self, identifier, code, version=1, key=None):
        return self.post(f'/api/challenges/{identifier}/attempts/', {'code': code, 'content_version': version}, key)

    def unlock(self):
        for identifier, source in SOLUTIONS.items():
            response = self.attempt(identifier, source, 2 if identifier == 'html-01' else 1)
            self.assertEqual(response.status_code, 201)
            self.assertTrue(response.json()['passed'])

    def test_N17_unlock_version_owner_csrf_idempotency_and_existing_completion(self):
        self.assertEqual(self.attempt('html-04', REFERENCE).status_code, 403)
        self.unlock()
        original_ids = list(MissionCompletion.objects.order_by('mission_id').values_list('id', flat=True))
        self.assertEqual(self.attempt('html-04', REFERENCE, version=2).status_code, 409)
        self.assertEqual(self.post('/api/challenges/html-04/attempts/', {'code': REFERENCE, 'content_version': 1, 'passed': True}).status_code, 400)
        self.assertEqual(self.post('/api/challenges/html-04/attempts/', {'code': REFERENCE, 'content_version': 1, 'owner': 'forged'}).status_code, 400)
        self.assertEqual(self.post('/api/challenges/html-04/attempts/', {'code': REFERENCE, 'content_version': 1}, origin='http://evil.invalid').status_code, 403)
        anonymous = Client(enforce_csrf_checks=True)
        self.assertEqual(anonymous.post('/api/challenges/html-04/attempts/', '{}', content_type='application/json').status_code, 403)
        key = uuid.uuid4()
        created = self.attempt('html-04', REFERENCE, key=key)
        replay = self.attempt('html-04', REFERENCE, key=key)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(replay.status_code, 200)
        self.assertEqual(created.json(), replay.json())
        self.assertEqual(self.attempt('html-04', REFERENCE+' ', key=key).status_code, 409)
        self.assertEqual(Attempt.objects.filter(mission_id='html-04').count(), 1)
        self.assertEqual(MissionCompletion.objects.filter(mission_id='html-04').count(), 1)
        self.assertEqual(list(MissionCompletion.objects.exclude(mission_id='html-04').order_by('mission_id').values_list('id', flat=True)), original_ids)
        state = self.client.get('/api/progress/').json()
        self.assertEqual(next(m for m in state['missions'] if m['mission_id']=='html-04')['state'], 'completed')
        other = Client(enforce_csrf_checks=True)
        token = other.get('/api/csrf/').json()['csrf_token']
        self.assertEqual(other.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=token).status_code, 201)
        self.assertEqual(other.post('/api/challenges/html-04/attempts/', json.dumps({'code': REFERENCE, 'content_version': 1}),
                         content_type='application/json', HTTP_X_CSRFTOKEN=token, HTTP_IDEMPOTENCY_KEY=str(key)).status_code, 403)

    def test_rate_limit_and_source_body_bounds_do_not_bind_an_attempt(self):
        self.unlock()
        self.assertEqual(self.attempt('html-04', 'x'*32769).status_code, 413)
        self.assertEqual(self.client.post('/api/challenges/html-04/attempts/', b' '*65537,
                         content_type='application/json', HTTP_X_CSRFTOKEN=self.token,
                         HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4())).status_code, 413)
        with patch('apps.learning.progress.check_retry_after', return_value=17):
            rejected = self.attempt('html-04', REFERENCE)
        self.assertEqual(rejected.status_code, 429)
        self.assertEqual(rejected.headers['Retry-After'], '17')
        self.assertFalse(Attempt.objects.filter(mission_id='html-04').exists())

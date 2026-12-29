import json
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import uuid

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client, SimpleTestCase, TestCase

from .css_check import CssRejected, check_css_mission, parse_css_ir
from .css_content import css_packets
from .models import Attempt, AttemptReplay, Challenge, Lesson, MissionCompletion
from .publication import public_missions
from .validators import VALIDATORS

ROOT = Path(settings.BASE_DIR).parent
CASES = json.loads((ROOT / 'docs/learning/final-04/css-parity-corpus.json').read_text('utf-8'))
REFERENCES = {p['mission']['id']: p['reference_solution'] for p in css_packets()}
REFERENCES.update({'html-01': '<p>Добро пожаловать на остров!</p>', 'css-01': '.portal{background:#8b5cf6;border-radius:16px;}'})


def command(name, **kwargs):
    call_command(name, stdout=StringIO(), **kwargs)


class CssAstTests(SimpleTestCase):
    def test_all_golden_ir_targets_and_adversarial_cases(self):
        for case in CASES:
            with self.subTest(mission=case['mission'], case=case['id']):
                try:
                    actual = parse_css_ir(case['mission'], 1, case['code'])
                except CssRejected:
                    actual = None
                self.assertEqual(actual, case['ir'])
                self.assertEqual(not check_css_mission(case['mission'], case['code']), case['passed'])

    def test_approved_feedback_and_scoping(self):
        for p in css_packets():
            for case in p['test_cases']['negative']:
                with self.subTest(mission=p['mission']['id'], case=case['id']):
                    feedback = check_css_mission(p['mission']['id'], case['code'])
                    self.assertEqual(feedback[0]['criterion'], case['criterion'])
                    self.assertEqual(feedback[0]['message'], p['feedback_messages'][case['criterion']])
        for identifier, version in [('css-01', 1), ('css-02', 2), ('html-02', 1), ('../css-02', 1), ('css-02', True)]:
            with self.assertRaises(CssRejected):
                parse_css_ir(identifier, version, REFERENCES['css-02'])


class CssPublicationTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html_island'):
            command(name)

    def snapshot(self):
        return [list(model.objects.order_by('pk').values()) for model in
                (Challenge, Lesson, Challenge.prerequisites.through, Challenge.related_tracks.through, Attempt, AttemptReplay, MissionCompletion)]

    def test_publication_dry_run_repeat_and_legacy_commands_preserve_all_records(self):
        original = self.snapshot()
        css01 = Challenge.objects.get(mission_id='css-01')
        command('publish_css_kingdom', dry_run=True)
        self.assertEqual(self.snapshot(), original)
        command('publish_css_kingdom')
        self.assertEqual(len(public_missions()), 16)
        self.assertEqual(list(Challenge.objects.filter(pk__in=[row['id'] for row in original[0]]).order_by('pk').values()), original[0])
        full = self.snapshot()
        for name in ('publish_css_kingdom', 'publish_intro_missions', 'seed_learning_catalog', 'publish_wave31', 'publish_html04', 'publish_html_island'):
            command(name)
            self.assertEqual(self.snapshot(), full, name)
        command('publish_css_kingdom', dry_run=True)
        self.assertEqual(self.snapshot(), full)
        self.assertEqual(Challenge.objects.get(pk=css01.pk).content_version, 1)
        self.assertEqual(Challenge.objects.get(pk=css01.pk).check_type, 'css_portal')
        for p in css_packets():
            public = self.client.get(f"/api/challenges/{p['mission']['id']}/").json()
            self.assertEqual(public, p['mission'])
            self.assertNotIn('reference_solution', public)
        lesson = Lesson.objects.get(slug='css-foundations').content
        self.assertTrue(lesson.startswith(next(row['content'] for row in original[1] if row['slug']=='css-foundations')))
        for p in css_packets():
            self.assertEqual(lesson.count(p['lessonContent']), 1)

    def test_missing_last_validator_rolls_back_all_six_missions_and_chapters(self):
        original = self.snapshot()
        with patch.dict(VALIDATORS, {('css-07', 1): None}):
            with self.assertRaises(CommandError):
                command('publish_css_kingdom')
        self.assertEqual(self.snapshot(), original)

    def test_baseline_rule_relationship_and_lesson_drift_refuse_without_overwrite(self):
        command('publish_css_kingdom')
        for identifier, field, value in [('css-01', 'title', 'Owner edit'), ('css-03', 'validation_rules', {'x': True}),
                                          ('css-06', 'content_version', 2)]:
            record = Challenge.objects.get(mission_id=identifier)
            previous = getattr(record, field)
            Challenge.objects.filter(pk=record.pk).update(**{field: value})
            original = self.snapshot()
            with self.assertRaises(CommandError): command('publish_css_kingdom')
            self.assertEqual(self.snapshot(), original)
            Challenge.objects.filter(pk=record.pk).update(**{field: previous})
        Challenge.objects.get(mission_id='css-07').prerequisites.clear()
        original = self.snapshot()
        with self.assertRaises(CommandError): command('publish_css_kingdom')
        self.assertEqual(self.snapshot(), original)
        lesson = Lesson.objects.get(slug='css-foundations')
        lesson.content += ' owner edit'; lesson.save(update_fields=['content'])
        original = self.snapshot()
        with self.assertRaises(CommandError): command('publish_intro_missions')
        self.assertEqual(self.snapshot(), original)


class CssProgressTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html_island'):
            command(name)
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get('/api/csrf/').json()['csrf_token']
        self.client.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=self.token)
        for identifier in ('html-01', 'css-01'):
            self.assertEqual(self.post(identifier).status_code, 201)
        self.legacy = list(MissionCompletion.objects.order_by('mission_id').values())
        self.legacy_attempts = list(Attempt.objects.order_by('id').values())
        self.legacy_replays = list(AttemptReplay.objects.order_by('pk').values())
        command('publish_css_kingdom')

    def post(self, identifier, code=None, version=1, key=None, **extra):
        return self.client.post(f'/api/challenges/{identifier}/attempts/', json.dumps({
            'code': REFERENCES[identifier] if code is None else code,
            'content_version': 2 if identifier=='html-01' else version, **extra}), content_type='application/json',
            HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='http://testserver', HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()))

    def finish(self):
        for identifier in ('css-02', 'css-03', 'css-05', 'css-06'):
            result = self.post(identifier); self.assertEqual(result.status_code, 201); self.assertTrue(result.json()['passed'])
        self.assertEqual(self.post('css-07').status_code, 403)  # typography side branch remains required
        for identifier in ('css-04', 'css-07'):
            result = self.post(identifier); self.assertEqual(result.status_code, 201); self.assertTrue(result.json()['passed'])

    def test_existing_completion_and_replay_preserved_and_graph_replay_guards(self):
        self.assertEqual(list(MissionCompletion.objects.order_by('mission_id').values()), self.legacy)
        self.assertEqual(list(Attempt.objects.order_by('id').values()), self.legacy_attempts)
        self.assertEqual(list(AttemptReplay.objects.order_by('pk').values()), self.legacy_replays)
        self.assertEqual(self.post('css-07').status_code, 403)
        self.assertEqual(self.post('css-02', version=2).status_code, 409)
        for key in ('owner', 'passed', 'ir', 'geometry'):
            self.assertEqual(self.post('css-02', **{key: True}).status_code, 400)
        self.finish()
        key = uuid.uuid4()
        first = self.post('css-07', key=key)
        replay = self.post('css-07', key=key)
        self.assertEqual(first.status_code, 201); self.assertEqual(replay.status_code, 200)
        self.assertEqual(first.json(), replay.json())
        self.assertFalse(first.json()['completion']['created'])
        self.assertEqual(self.post('css-07', code=REFERENCES['css-07']+' ', key=key).status_code, 409)
        self.assertEqual(list(MissionCompletion.objects.filter(mission_id__in=['html-01','css-01']).order_by('mission_id').values()), self.legacy)
        progress = self.client.get('/api/progress/').json()
        self.assertEqual(len(progress['missions']), 16)
        self.assertEqual(sum(row['state']=='completed' for row in progress['missions'] if row['mission_id'].startswith('css-')), 7)
        other = Client(enforce_csrf_checks=True)
        token = other.get('/api/csrf/').json()['csrf_token']
        other.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=token)
        result = other.post('/api/challenges/css-07/attempts/', json.dumps({'code':REFERENCES['css-07'],'content_version':1}),
                            content_type='application/json', HTTP_X_CSRFTOKEN=token, HTTP_IDEMPOTENCY_KEY=str(key))
        self.assertEqual(result.status_code, 403)

    def test_actual_rate_limit_source_body_and_origin_guards(self):
        self.assertEqual(self.post('css-02', code='x'*32769).status_code, 413)
        self.assertEqual(self.client.post('/api/challenges/css-02/attempts/', b' '*65537, content_type='application/json',
                         HTTP_X_CSRFTOKEN=self.token).status_code, 413)
        for identifier in REFERENCES:
            if not identifier.startswith('css-0') or identifier == 'css-01': continue
            self.assertEqual(self.client.post(f'/api/challenges/{identifier}/attempts/', '{}', content_type='application/json').status_code, 403)
            self.assertEqual(self.client.post(f'/api/challenges/{identifier}/attempts/', '{}', content_type='application/json',
                             HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='https://evil.invalid').status_code, 403)
        self.finish()
        before = list(MissionCompletion.objects.order_by('mission_id').values())
        self.assertEqual(self.post('css-07').status_code, 201)
        self.assertEqual(self.post('css-07').status_code, 201)
        count = Attempt.objects.count()
        response = self.post('css-07')
        self.assertEqual(response.status_code, 429)
        self.assertGreater(int(response.headers['Retry-After']), 0)
        self.assertEqual(Attempt.objects.count(), count)
        self.assertEqual(list(MissionCompletion.objects.order_by('mission_id').values()), before)

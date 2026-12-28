import json
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import uuid

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client, SimpleTestCase, TestCase

from .html_completion_check import check_card, check_landmarks, check_document
from .html_completion_content import completion_payloads
from .models import Attempt, AttemptReplay, Challenge, Lesson, MissionCompletion
from .publication import public_missions
from .test_progress import SOLUTIONS
from .validators import VALIDATORS

CASES = json.loads((Path(settings.BASE_DIR).parent / 'docs/learning/final-03/html-05-07-cases.json').read_text('utf-8'))
REFERENCES = {item['mission']: item['code'] for item in CASES if item['id'] == 'reference'}
REFERENCES['html-04'] = json.loads((Path(settings.BASE_DIR).parent / 'docs/learning/final-03/html-04-cases.json').read_text('utf-8'))[0]['code']


def command(name, **kwargs):
    call_command(name, stdout=StringIO(), **kwargs)


class CompletionRubricTests(SimpleTestCase):
    def test_approved_positive_negative_corpus(self):
        checks = {'html-05': check_card, 'html-06': check_landmarks, 'html-07': check_document}
        for case in CASES:
            with self.subTest(mission=case['mission'], case=case['id']):
                self.assertEqual(not checks[case['mission']](case['code']), case['passed'])

    def test_document_unicode_entity_doctype_and_namespace_boundaries(self):
        reference = REFERENCES['html-07']
        self.assertEqual(check_document(reference.replace('Всё', 'Все\u0308')), [])
        self.assertEqual(check_document(reference.replace('<!doctype html>', '<!DOCTYPE HTML>').replace('lang="ru"', 'LANG="ru"')), [])
        for source in (reference.replace('<html', '<html xmlns="http://www.w3.org/1999/xhtml"'),
                       reference.replace('<head>', '<head><base href="https://evil.invalid/">'),
                       reference.replace('Имя: Мира', 'Имя:&#133;Мира'),
                       reference.replace('charset="utf-8"', 'charset="utf-8" CHARSET="utf-8"'),
                       reference + '<!doctype html>', reference.replace('</html>', ''),
                       reference.replace('<!doctype html>', '<!doctype html PUBLIC "" "">')):
            self.assertTrue(check_document(source))


class CompletionPublicationTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html04'):
            command(name)

    def snapshot(self):
        return [list(model.objects.order_by('pk').values()) for model in
                (Challenge, Lesson, Challenge.prerequisites.through, Challenge.related_tracks.through,
                 Attempt, AttemptReplay, MissionCompletion)]

    def test_dry_run_repeat_and_old_commands_preserve_records_and_seven_chapters(self):
        old = self.snapshot()
        command('publish_html_island', dry_run=True)
        self.assertEqual(self.snapshot(), old)
        command('publish_html_island')
        complete = self.snapshot()
        for name in ('publish_html_island', 'seed_learning_catalog', 'publish_wave31', 'publish_html04', 'publish_intro_missions'):
            command(name)
            self.assertEqual(self.snapshot(), complete, name)
        command('publish_html_island', dry_run=True)
        self.assertEqual(self.snapshot(), complete)
        self.assertEqual(len(public_missions()), 10)
        for payload in completion_payloads():
            self.assertEqual(self.client.get(f"/api/challenges/{payload['mission']['id']}/").json(), payload['mission'])
        lesson = Lesson.objects.get(slug='html-foundations').content
        self.assertTrue(lesson.startswith(old[1][0]['content']))
        for payload in completion_payloads():
            self.assertEqual(lesson.count(payload['lessonContent']), 1)

    def test_missing_validator_rolls_back_all_three_missions_and_lesson(self):
        old = self.snapshot()
        with patch.dict(VALIDATORS, {('html-07', 1): None}):
            with self.assertRaises(CommandError):
                command('publish_html_island')
        self.assertEqual(self.snapshot(), old)

    def test_drift_refuses_without_overwriting_any_records(self):
        command('publish_html_island')
        for identifier, field, value in [('html-04', 'title', 'Owner edit'), ('html-05', 'validation_rules', {'owner': True}),
                                          ('html-06', 'instructions', 'Owner edit')]:
            record = Challenge.objects.get(mission_id=identifier)
            original = getattr(record, field)
            Challenge.objects.filter(pk=record.pk).update(**{field: value})
            snapshot = self.snapshot()
            with self.assertRaises(CommandError):
                command('publish_html_island')
            self.assertEqual(self.snapshot(), snapshot)
            Challenge.objects.filter(pk=record.pk).update(**{field: original})
        Challenge.objects.get(mission_id='html-07').prerequisites.clear()
        snapshot = self.snapshot()
        with self.assertRaises(CommandError):
            command('publish_html_island')
        self.assertEqual(self.snapshot(), snapshot)


class CompletionProgressTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html04'):
            command(name)
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get('/api/csrf/').json()['csrf_token']
        self.client.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=self.token)
        for identifier, code in {**SOLUTIONS, 'html-04': REFERENCES['html-04']}.items():
            response = self.attempt(identifier, code, version=2 if identifier == 'html-01' else 1)
            self.assertEqual(response.status_code, 201)
            self.assertTrue(response.json()['passed'])
        self.old_completions = list(MissionCompletion.objects.order_by('mission_id').values())
        self.old_attempts = list(Attempt.objects.order_by('id').values())
        command('publish_html_island')

    def attempt(self, identifier, code, version=1, key=None, **extra):
        return self.client.post(f'/api/challenges/{identifier}/attempts/', json.dumps({'code': code, 'content_version': version, **extra}),
               content_type='application/json', HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='http://testserver',
               HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()))

    def test_existing_progress_unlock_chain_and_exact_replay_after_publication(self):
        self.assertEqual(list(MissionCompletion.objects.order_by('mission_id').values()), self.old_completions)
        self.assertEqual(list(Attempt.objects.order_by('id').values()), self.old_attempts)
        self.assertEqual(self.attempt('html-07', REFERENCES['html-07']).status_code, 403)
        for identifier in ('html-05', 'html-06', 'html-07'):
            self.assertEqual(self.attempt(identifier, REFERENCES[identifier], version=2).status_code, 409)
            self.assertEqual(self.attempt(identifier, REFERENCES[identifier], owner='forged').status_code, 400)
            key = uuid.uuid4()
            result = self.attempt(identifier, REFERENCES[identifier], key=key)
            self.assertEqual(result.status_code, 201)
            self.assertTrue(result.json()['passed'])
            replay = self.attempt(identifier, REFERENCES[identifier], key=key)
            self.assertEqual(replay.status_code, 200)
            self.assertEqual(replay.json(), result.json())
            self.assertEqual(self.attempt(identifier, REFERENCES[identifier]+' ', key=key).status_code, 409)
        self.assertEqual(Attempt.objects.count(), 7)
        self.assertEqual(MissionCompletion.objects.count(), 7)
        progress = self.client.get('/api/progress/').json()
        self.assertEqual(len(progress['missions']), 10)
        self.assertTrue(all(row['state']=='completed' for row in progress['missions'] if row['mission_id'].startswith('html-')))
        self.assertEqual(list(MissionCompletion.objects.filter(mission_id__in=SOLUTIONS).order_by('mission_id').values()), self.old_completions[:3])

    def test_csrf_origin_and_input_limits_keep_completion_unchanged(self):
        for identifier in ('html-05', 'html-06', 'html-07'):
            self.assertEqual(self.client.post(f'/api/challenges/{identifier}/attempts/', '{}', content_type='application/json').status_code, 403)
            self.assertEqual(self.client.post(f'/api/challenges/{identifier}/attempts/', '{}', content_type='application/json',
                             HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='https://evil.invalid').status_code, 403)
        self.assertEqual(self.attempt('html-05', 'x'*32769).status_code, 413)
        self.assertEqual(list(MissionCompletion.objects.order_by('mission_id').values()), self.old_completions)

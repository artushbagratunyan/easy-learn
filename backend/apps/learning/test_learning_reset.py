import json
from io import StringIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, SimpleTestCase

from .html_check import check_first_words
from .management.commands.seed_learning_catalog import PUBLIC_FIELDS
from .models import Challenge, Lesson
from .publication import public_missions
from .validators import VALIDATORS, MissionValidator, get_validator


class FragmentTests(SimpleTestCase):
    def test_normalization_and_explicit_pair(self):
        for source in ('<p>Добро пожаловать на остров!</p>',
                       '\n<P > Добро&nbsp;пожаловать\nна остров! </P >\n',
                       '<!-- берег --><p>Добро пожаловать на остров!</p>'):
            self.assertEqual(check_first_words(source), [])
        self.assertEqual(check_first_words('<p>Добро пожаловать на остров!')[0]['criterion'], 'syntax')
        self.assertEqual(check_first_words(' ')[0]['criterion'], 'empty')

    def test_rejects_active_content_and_html5_repair(self):
        greeting = 'Добро пожаловать на остров!'
        for source in (
            f'<p onmouseover="alert(1)">{greeting}</p>', f'<p STYLE="color:red">{greeting}</p>',
            f'<p src="//example.invalid">{greeting}</p>', f'<p><svg/onload=alert(1)>{greeting}</p>',
            f'<p><math><mtext>{greeting}</mtext></math></p>', f'<p><iframe>{greeting}</iframe></p>',
            f'<p><script>{greeting}</script></p>', f'<p><img src="//example.invalid">{greeting}</p>',
            f'<p><div>{greeting}</div></p>', f'<p><p>{greeting}</p></p>',
            f'<p>{greeting}</div>', f'<html><body><p>{greeting}</p></body></html>',
            '<div>' * 1000, '<div></div>' * 150,
        ):
            with self.subTest(source=source[:60]):
                self.assertTrue(check_first_words(source))

    def test_validator_requires_explicit_identity_version_and_type(self):
        mission = SimpleNamespace(mission_id='html-01', content_version=2, check_type='html_structure')
        self.assertIsNotNone(get_validator(mission))
        for field, value in (('mission_id', 'html-02'), ('content_version', 1), ('check_type', 'python')):
            candidate = SimpleNamespace(**{**vars(mission), field: value})
            self.assertIsNone(get_validator(candidate))
        # A later mission can register a distinct callable without changing dispatch.
        second = SimpleNamespace(mission_id='html-02', content_version=1, check_type='html_structure')
        with patch.dict(VALIDATORS, {('html-02', 1): MissionValidator('html_structure', lambda code: [])}):
            self.assertEqual(get_validator(second).validate('data only'), [])


class ContentUpgradeTests(TestCase):
    def setUp(self):
        call_command('seed_learning_catalog', stdout=StringIO())
        self.mission = Challenge.objects.get(mission_id='html-01')
        self.lesson = Lesson.objects.get(slug='html-foundations')
        old = json.loads((Path(__file__).parent / 'catalog_revisions/html-01-v1.json').read_text('utf-8'))
        for field in PUBLIC_FIELDS:
            setattr(self.mission, field, old['mission'].get(field, 1))
        self.mission.save()
        self.lesson.objective = old['mission']['objective']
        self.lesson.content = old['lessonContent']
        self.lesson.save()

    def test_dry_run_then_upgrade_preserves_ids_and_is_repeatably_seedable(self):
        self.assertEqual(public_missions(), [])  # v1 is never graded with v2 rules
        call_command('update_learning_content', from_version=1, dry_run=True, stdout=StringIO())
        self.mission.refresh_from_db()
        self.assertEqual(self.mission.content_version, 1)
        call_command('update_learning_content', from_version=1, stdout=StringIO())
        upgraded = Challenge.objects.get(pk=self.mission.pk)
        self.assertEqual(upgraded.content_version, 2)
        self.assertEqual(upgraded.lesson_id, self.lesson.pk)
        call_command('seed_learning_catalog', stdout=StringIO())
        self.assertEqual(len(public_missions()), 1)
        with self.assertRaises(CommandError):
            call_command('update_learning_content', from_version=1, stdout=StringIO())

    def test_modified_content_and_private_rules_fail_without_partial_writes(self):
        baseline = self.lesson.content
        for changes in ({'title': 'Owner edit'}, {'validation_rules': {'private': True}}):
            with self.subTest(changes=changes):
                original_title = self.mission.title
                Challenge.objects.filter(pk=self.mission.pk).update(**changes)
                with self.assertRaises(CommandError):
                    call_command('update_learning_content', from_version=1, stdout=StringIO())
                self.lesson.refresh_from_db()
                self.assertEqual(self.lesson.content, baseline)
                Challenge.objects.filter(pk=self.mission.pk).update(title=original_title, validation_rules={})

    def test_stale_version_cannot_receive_a_success_response(self):
        call_command('update_learning_content', from_version=1, stdout=StringIO())
        response = self.client.post('/api/challenges/html-01/check/',
                                    {'code': '<p>Добро пожаловать на остров!</p>', 'content_version': 1},
                                    content_type='application/json')
        self.assertEqual(response.status_code, 409)
        self.assertNotIn('passed', response.json())

    def test_upgrade_does_not_republish_deliberately_hidden_content(self):
        Challenge.objects.filter(pk=self.mission.pk).update(is_published=False)
        with self.assertRaises(CommandError):
            call_command('update_learning_content', from_version=1, stdout=StringIO())
        self.mission.refresh_from_db()
        self.assertFalse(self.mission.is_published)
        self.assertEqual(self.mission.content_version, 1)

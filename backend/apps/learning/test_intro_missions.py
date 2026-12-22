from django.test import TestCase
from django.core.management import call_command
from .intro_checks import check_css_portal, check_js_greeting, check_python_greeting
from .publication import public_missions
from .models import Challenge


class IntroMissionTests(TestCase):
    def test_css_cascade_and_syntax(self):
        self.assertEqual(check_css_portal('.portal { background: #8B5CF6; border-radius: 16px; }'), [])
        self.assertEqual(check_css_portal('.portal { background-color: rgb(139, 92, 246); border-radius: 16px; }'), [])
        for code in ('.portal { background: #8b5cf6; background: #000000; border-radius: 16px; }',
                     '.portal { background: url(https://example.com); border-radius: 16px; }',
                     '.other { background: #8b5cf6; border-radius: 16px; }',
                     '.portal { background: #8b5cf6; border-radius: 0px; }'):
            self.assertTrue(check_css_portal(code))

    def test_js_accepts_only_one_literal_call(self):
        for code in ('console.log("Привет, JavaScript!");', "console . log('Привет, JavaScript!')"):
            self.assertEqual(check_js_greeting(code), [])
        for code in ('console.log("другое");', 'console.log("Привет, JavaScript!"); alert(1)',
                     'while(true){}', 'console.log(`${fetch("/")}`)', 'console.log("Привет, JavaScript!" + "");'):
            self.assertTrue(check_js_greeting(code))

    def test_python_parses_without_execution(self):
        for code in ('print("Привет, Python!")', "print('Привет, Python!') # приветствие"):
            self.assertEqual(check_python_greeting(code), [])
        for code in ('print("другое")', 'import os\nprint("Привет, Python!")',
                     'print(__import__("os").getcwd())', 'while True: pass',
                     'print("Привет, Python!", end="")', 'print("Привет, Python!")\nprint("ещё")'):
            self.assertTrue(check_python_greeting(code))

    def test_publication_is_idempotent_and_requires_html(self):
        call_command('seed_learning_catalog', verbosity=0)
        call_command('publish_intro_missions', verbosity=0)
        call_command('publish_intro_missions', verbosity=0)
        self.assertEqual({m.mission_id for m in public_missions()}, {'html-01', 'css-01', 'javascript-01', 'python-01'})
        for identifier in ('css-01', 'javascript-01'):
            self.assertEqual(list(Challenge.objects.get(mission_id=identifier).prerequisites.values_list('mission_id', flat=True)), ['html-01'])

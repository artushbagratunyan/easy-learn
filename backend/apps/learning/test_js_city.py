import json
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import uuid
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client, SimpleTestCase, TestCase
from .js_bounded import (LIMITS, JsRejected, preflight, compile_program, run_model, Machine)
from .js_check import check_js_mission
from .js_content import js_packets
from .models import Challenge, Lesson, Attempt, AttemptReplay, MissionCompletion, CheckRateWindow
from .publication import public_missions
from .validators import VALIDATORS

ROOT = Path(settings.BASE_DIR).parent
CORPUS = json.loads((ROOT / 'docs/learning/final-05/js-corpus.json').read_text('utf-8'))
BOUNDARIES = json.loads((ROOT / 'docs/learning/final-05/js-boundaries.json').read_text('utf-8'))


class JsModelTests(SimpleTestCase):
    def test_references_alternatives_starters_and_adversarial_rubrics(self):
        for case in CORPUS:
            if 'passed' in case:
                with self.subTest(mission=case['mission'], case=case['id']):
                    self.assertEqual(not check_js_mission(case['mission'], case['code']), case['passed'])

    def test_all_published_n_and_n_plus_one_boundaries(self):
        for case in BOUNDARIES:
            with self.subTest(case=case['id']):
                def run():
                    if case['stage'] == 'preflight': return preflight(case['code'])
                    if case['stage'] == 'compile': return compile_program(case['mission'], case['code'])
                    return run_model(case['mission'], case['code'], events=case.get('events', []))
                if case['accepted']:
                    result = run()
                    if case['id'] == 'nodes512/N': self.assertEqual(result['metrics']['nodes'], 512)
                else:
                    with self.assertRaises(JsRejected) as e: run()
                    self.assertEqual(e.exception.kind, 'complexity')

    def test_exact_4096_execution_steps_and_first_excess_step(self):
        source = 'function findPlace(items,query) { return items.indexOf(query); }'
        program = compile_program('javascript-05', source)
        baseline = Machine(program).start()
        baseline.invoke('findPlace', [[], ''])
        base = baseline.total
        needed = 4096 - base - 32
        lengths = [1] * 32
        for i in range(32):
            extra = min(127, needed - sum(lengths))
            lengths[i] += extra
        values = ['x' * n for n in lengths]
        result = Machine(program).start()
        result.invoke('findPlace', [values, ''])
        self.assertEqual(result.total, 4096)
        values[lengths.index(min(lengths))] += 'x'
        with self.assertRaises(JsRejected) as e: Machine(program).start().invoke('findPlace', [values, ''])
        self.assertEqual(e.exception.kind, 'complexity')

    def test_scenario_fuel_and_runtime_call_guards_at_exact_boundary(self):
        p = compile_program('javascript-05', 'function f() { return 0; }')
        m = Machine(p)
        m.steps, m.total = 0, 0
        for _ in range(16):
            m.steps = 0
            m.fuel(4096)
        self.assertEqual(m.total, 65536)
        m.steps = 0
        with self.assertRaises(JsRejected): m.fuel()
        m = Machine(p)
        m.call_depth = 3
        self.assertEqual(m.invoke('f', []), 0)
        m.call_depth = 4
        with self.assertRaises(JsRejected): m.invoke('f', [])

    def test_server_fixture_deadline_fails_closed_at_first_overrun(self):
        p = compile_program('javascript-05', 'function f() { return 0; }')
        with patch('apps.learning.js_bounded.perf_counter', side_effect=[0, 0.05, 0.050001]):
            m = Machine(p)  # Exactly50ms is within the approved fixture ceiling.
            with self.assertRaises(JsRejected) as error: m.fuel()
            self.assertEqual(error.exception.kind, 'complexity')

    def test_standard_tdz_const_scopes_and_utf16_comparison(self):
        for source in ('console.log(x);const x=1;', 'const x=1;x=2;', 'if (false) { console.log(unknown); }'):
            with self.assertRaises(JsRejected): run_model('javascript-04', source)
        result = run_model('javascript-05', 'console.log("😀" < "\uffff");')
        self.assertEqual(result['trace'][0]['stdout'], [True])
        source = 'const x=1;function f() { return x; }function g() { const local=2;return f(); }console.log(g());'
        self.assertEqual(run_model('javascript-05', source)['trace'][0]['stdout'], [1])

    def test_malformed_and_unsupported_are_distinct_and_never_echo_source(self):
        for source, expected in [('let x = ;', 'syntax'), ('const x = () => 1;', 'unsupported'), ('console.log(0)', 'unsupported'), ('while(true){}', 'unsupported')]:
            feedback = check_js_mission('javascript-02', source)
            self.assertEqual(feedback[0]['criterion'], expected)
            self.assertNotIn(source, feedback[0]['message'])


def command(name, **kwargs):
    call_command(name, stdout=StringIO(), **kwargs)


class JsPublicationTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html_island', 'publish_css_kingdom'):
            command(name)

    def snapshot(self):
        return [list(m.objects.order_by('pk').values()) for m in (Challenge, Lesson, Challenge.prerequisites.through, Attempt, AttemptReplay, MissionCompletion)]

    def test_atomic_repeat_preserves_versions_pk_and_old_content(self):
        original = self.snapshot()
        command('publish_javascript_city', dry_run=True)
        self.assertEqual(self.snapshot(), original)
        command('publish_javascript_city')
        self.assertEqual(len(public_missions()), 22)
        self.assertEqual(list(Challenge.objects.filter(pk__in=[r['id'] for r in original[0]]).order_by('pk').values()), original[0])
        full = self.snapshot()
        for name in ('publish_javascript_city', 'publish_intro_missions', 'seed_learning_catalog', 'publish_wave31', 'publish_html_island', 'publish_css_kingdom'):
            command(name)
            self.assertEqual(self.snapshot(), full, name)
        command('publish_javascript_city', dry_run=True)
        self.assertEqual(self.snapshot(), full)
        for p in js_packets():
            self.assertEqual(self.client.get('/api/challenges/' + p['mission']['id'] + '/').json(), p['mission'])
        intro = Challenge.objects.get(mission_id='javascript-01')
        self.assertEqual((intro.content_version, intro.check_type), (1, 'js_greeting'))
        self.assertEqual(Challenge.objects.get(mission_id='javascript-06').prerequisites.count(), 3)

    def test_last_missing_validator_and_drift_roll_back_entire_publication(self):
        original = self.snapshot()
        with patch.dict(VALIDATORS, {('javascript-07', 1): None}):
            with self.assertRaises(CommandError): command('publish_javascript_city')
        self.assertEqual(self.snapshot(), original)
        command('publish_javascript_city')
        for mission, field, value in [('javascript-01', 'title', 'owner edit'), ('javascript-03', 'validation_rules', {'x': True}), ('javascript-07', 'content_version', 2)]:
            record = Challenge.objects.get(mission_id=mission)
            old = getattr(record, field)
            Challenge.objects.filter(pk=record.pk).update(**{field: value})
            snapshot = self.snapshot()
            with self.assertRaises(CommandError): command('publish_javascript_city')
            self.assertEqual(self.snapshot(), snapshot)
            Challenge.objects.filter(pk=record.pk).update(**{field: old})


class JsProgressTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog', 'publish_wave31', 'publish_intro_missions', 'publish_html_island', 'publish_css_kingdom'):
            command(name)
        self.client = Client(enforce_csrf_checks=True)
        self.token = self.client.get('/api/csrf/').json()['csrf_token']
        self.client.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=self.token)
        self.references = {'html-01': '<p>Добро пожаловать на остров!</p>', 'javascript-01': 'console.log("Привет, JavaScript!");'}
        for n in (2, 3):
            p = json.loads((ROOT / f'docs/learning/wave-3.1/html-0{n}-v1.json').read_text('utf-8'))
            self.references[f'html-0{n}'] = p.get('reference_solution') or p.get('referenceSolution')
        if not self.references['html-02']:
            self.references['html-02'] = '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>'
            self.references['html-03'] = '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>'
        self.references['html-04'] = json.loads((ROOT / 'docs/learning/final-03/html-04-cases.json').read_text('utf-8'))[0]['code']
        self.references['html-05'] = next(x['code'] for x in json.loads((ROOT / 'docs/learning/final-03/html-05-07-cases.json').read_text('utf-8')) if x['mission'] == 'html-05' and x['id'] == 'reference')
        self.references.update({p['mission']['id']: p['reference_solution'] for p in js_packets()})
        for mission in ('html-01', 'javascript-01'):
            self.assertEqual(self.post(mission).status_code, 201)
        self.original = list(MissionCompletion.objects.order_by('mission_id').values())
        self.attempts = list(Attempt.objects.order_by('id').values())
        self.replays = list(AttemptReplay.objects.order_by('pk').values())
        command('publish_javascript_city')

    def post(self, mission, code=None, version=None, key=None, **extra):
        return self.client.post(f'/api/challenges/{mission}/attempts/', json.dumps(dict(
            code=self.references[mission] if code is None else code,
            content_version=version if version is not None else 2 if mission == 'html-01' else 1, **extra)),
            content_type='application/json', HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='http://testserver', HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()))

    def test_actual_js_unlock_old_progress_and_immutable_replay(self):
        self.assertEqual(list(MissionCompletion.objects.order_by('mission_id').values()), self.original)
        self.assertEqual(list(Attempt.objects.order_by('id').values()), self.attempts)
        self.assertEqual(list(AttemptReplay.objects.order_by('pk').values()), self.replays)
        self.assertEqual(self.post('javascript-07').status_code, 403)
        for n in range(2, 6):
            result = self.post(f'javascript-0{n}')
            self.assertEqual(result.status_code, 201)
            self.assertTrue(result.json()['passed'])
        self.assertEqual(self.post('javascript-06').status_code, 403)
        # A separate owned test batch; preserve session/Attempt/Completion rows.
        CheckRateWindow.objects.all().delete()
        for n in range(2, 6):
            self.assertTrue(self.post(f'html-0{n}').json()['passed'])
        for n in (6, 7):
            result = self.post(f'javascript-0{n}')
            self.assertEqual(result.status_code, 201)
            self.assertTrue(result.json()['passed'])
        key = uuid.uuid4()
        first, replay = self.post('javascript-07', key=key), self.post('javascript-07', key=key)
        self.assertEqual((first.status_code, replay.status_code), (201, 200))
        self.assertEqual(first.json(), replay.json())
        self.assertEqual(self.post('javascript-07', code=self.references['javascript-07'] + ' ', key=key).status_code, 409)
        progress = self.client.get('/api/progress/').json()
        self.assertEqual(len(progress['missions']), 22)
        self.assertEqual(sum(x['state'] == 'completed' for x in progress['missions'] if x['mission_id'].startswith('javascript-')), 7)
        self.assertEqual(list(MissionCompletion.objects.filter(mission_id__in=('html-01', 'javascript-01')).order_by('mission_id').values()), self.original)
        other = Client(enforce_csrf_checks=True)
        token = other.get('/api/csrf/').json()['csrf_token']
        other.post('/api/guest-session/', '{}', content_type='application/json', HTTP_X_CSRFTOKEN=token)
        result = other.post('/api/challenges/javascript-07/attempts/', json.dumps({'code': self.references['javascript-07'], 'content_version': 1}), content_type='application/json', HTTP_X_CSRFTOKEN=token, HTTP_IDEMPOTENCY_KEY=str(key))
        self.assertEqual(result.status_code, 403)

    def test_js_request_and_profile_limits_do_not_create_completion(self):
        before = MissionCompletion.objects.count()
        self.assertEqual(self.post('javascript-02', version=2).status_code, 409)
        for field in ('owner', 'passed', 'ir', 'outputs', 'events'):
            self.assertEqual(self.post('javascript-02', **{field: True}).status_code, 400)
        self.assertEqual(self.post('javascript-02', code='x' * 32769).status_code, 413)
        result = self.post('javascript-02', code='x' * 8193)
        self.assertEqual(result.status_code, 201)
        self.assertEqual(result.json()['feedback'][0]['criterion'], 'complexity')
        for source in ('while(true){}', 'if(false){globalThis;}', 'eval("1")', 'let x = ;'):
            self.assertFalse(self.post('javascript-02', code=source).json()['passed'])
        self.assertEqual(MissionCompletion.objects.count(), before)
        for mission in (p['mission']['id'] for p in js_packets()):
            path = f'/api/challenges/{mission}/attempts/'
            self.assertEqual(self.client.post(path, '{}', content_type='application/json').status_code, 403)
            self.assertEqual(self.client.post(path, '{}', content_type='application/json', HTTP_X_CSRFTOKEN=self.token, HTTP_ORIGIN='https://evil.invalid').status_code, 403)
        self.assertEqual(self.client.post('/api/challenges/javascript-02/attempts/', b' ' * 65537, content_type='application/json', HTTP_X_CSRFTOKEN=self.token).status_code, 413)

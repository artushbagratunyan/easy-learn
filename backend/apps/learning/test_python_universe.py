import ast
from io import StringIO
import json
from pathlib import Path
from unittest.mock import patch
import uuid
from datetime import timedelta
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import Client,SimpleTestCase,TestCase
from django.utils import timezone
from .python_bounded import compile_program,run_model,Machine
from .python_syntax import PythonRejected,preflight
from .python_check import check_python_mission
from .python_content import python_packets
from .models import Challenge,Lesson,Attempt,AttemptReplay,MissionCompletion,CheckRateWindow,GuestActor
from .publication import public_missions
from .validators import VALIDATORS

ROOT=Path(settings.BASE_DIR).parent


def command(name,**kwargs):call_command(name,stdout=StringIO(),**kwargs)


class PythonModelTests(SimpleTestCase):
    def test_unchanged_integration_rubric_and_positional_local_names(self):
        packet=next(p for p in python_packets() if p['mission']['id']=='python-07')
        renamed=packet['reference_solution'].replace('stops','plan_trip')
        self.assertEqual(check_python_mission('python-07',renamed),[])
        self.assertEqual(run_model('python-07','def f():\n    f=3\n    return f\nprint(f())')['snapshot']['stdout'],[3])
        table='''def plan_trip(stops,costs,budget):
    for stop in stops:
        len("")
    if len(stops)==0:
        return 0
    if costs.get("Лагерь",-2)==0:
        return 0
    if costs.get("Лагерь",-2)==1:
        return 32
    if stops[0]=="Озеро":
        return -1
    if len(stops)==2:
        if stops[1]=="Озеро":
            return -1
        if stops[0]=="Порт" and stops[1]=="Порт":
            if budget<8:
                return -1
            return 8
        if budget<6:
            return -1
        return 6
    if budget<4:
        return -1
    return 4'''
        self.assertEqual(check_python_mission('python-07',table)[0]['criterion'],'integration')
        lookup='''routes={"Порт":4,"Музей":2}
query="Порт"
routes["Порт"]=6
if query=="Порт":
    print(6)
elif query=="Музей":
    print(2)
else:
    print(-1)
print(len(routes))'''
        self.assertEqual(check_python_mission('python-06',lookup)[0]['criterion'],'lookup')

    def test_clock_guards_include_compile_and_attempt_deadline(self):
        clock=[0.0]
        with patch('apps.learning.python_bounded.perf_counter',side_effect=lambda:clock[0]):
            program=compile_program('python-07','x=0')
            machine=Machine(program,trace=False).start()
            clock[0]=.05;machine.fuel(0)
            clock[0]=.050001
            with self.assertRaises(PythonRejected) as caught:machine.fuel(0)
            self.assertEqual(caught.exception.resource,'fixture_ms')
            clock[0]=.5
            machine=Machine(program,trace=False,attempt_deadline=.5)
            machine.fuel(0)
            clock[0]=.500001
            with self.assertRaises(PythonRejected) as caught:machine.fuel(0)
            self.assertEqual(caught.exception.resource,'attempt_ms')

    def test_scalar_fixture_controls_and_recursive_operand_liveness(self):
        for value in ('\x00','\t','\r','\u202e','\u2066'):
            with self.assertRaises(PythonRejected):run_model('python-07','x=0',overrides={'x':value})
        result=run_model('python-07','def f():\n    return 1\nprint([0,2][f()])\nprint(1 <= f() < 3)')
        self.assertEqual(result['snapshot']['stdout'],[2,True])
        self.assertEqual(check_python_mission('python-07','def plan_trip(a,b,c):\n    return 0\nx=plan_trip')[0]['criterion'],'unsupported')

    def test_print_values_remain_live_after_rebinding_and_invalid_fixture_list_fails(self):
        literal='"'+'a'*128+'"'
        kept=Machine(compile_program('python-07',f'x={literal}\nprint(x)\nx=0'),trace=False).start()
        dropped=Machine(compile_program('python-07',f'x={literal}\nx=0'),trace=False).start()
        self.assertGreater(kept.heap()-dropped.heap(),128)
        self.assertEqual(kept.stdout,['a'*128])
        for value in ([None],[[1]],[{}]):
            with self.assertRaises(PythonRejected):kept.input(value,'fixture')

    def test_approved_references_alternatives_pass_and_every_starter_fails(self):
        for p in python_packets():
            mission=p['mission']['id']
            for source in [p['reference_solution'],*p['alternative_sources']]:
                self.assertEqual(check_python_mission(mission,source),[],mission)
            self.assertTrue(check_python_mission(mission,p['mission']['starter_code']))

    def test_floor_arithmetic_bool_int_unicode_and_dict_order(self):
        result=run_model('python-07','print(-7 // 3)\nprint(-7 % 3)\nprint(7 % -3)\nprint("😀" > "\uffff")')
        self.assertEqual(result['snapshot']['stdout'],[-3,2,-2,True])
        for source in ('print(True + 1)','x=[1]\nprint(x[True])','print(True == 1)','print(True in [1])'):
            with self.assertRaises(PythonRejected):run_model('python-07',source)
        result=run_model('python-07','x={"2":2,"1":1}\nx["2"]=3')
        self.assertEqual(result['snapshot']['values']['x'],{'dict':[['2',3],['1',1]]})

    def test_alias_mutation_negative_index_and_input_alias_isolation(self):
        result=run_model('python-04','pack=["a","b"]\nbag=pack\nbag[-1]="c"\nprint(pack[1])')
        self.assertEqual(result['snapshot']['stdout'],['c'])
        source='def f(a,b):\n    a[0]=2\n    return b[0]\n'
        p=compile_program('python-07',source)
        m=Machine(p).start()
        raw=[1]
        a,b=m.input(raw,'a'),m.input(raw,'b')
        self.assertIs(a.data,b.data)
        self.assertEqual(m.invoke('f',[a,b]).data,2)
        self.assertEqual(raw,[1])
        fresh=Machine(p).start()
        self.assertEqual(fresh.input(raw,'a').data.items[0].data,1)

    def test_scopes_def_order_uninitialized_local_and_dead_code_validation(self):
        with self.assertRaises(PythonRejected):run_model('python-07','x=1\ndef f():\n    print(x)\n    x=2\nf()')
        with self.assertRaises(PythonRejected):run_model('python-07','print(f())\ndef f():\n    return 1')
        with self.assertRaises(PythonRejected):compile_program('python-07','if False:\n    print(unknown)')
        with self.assertRaises(PythonRejected):compile_program('python-07','def f():\n    return f()')
        result=run_model('python-07','def f():\n    if True:\n        total=2\n    for i in range(2):\n        total+=i\n    return total\nprint(f())')
        self.assertEqual(result['snapshot']['stdout'],[3])

    def test_malformed_unsupported_and_preflight_reject_never_call_parser(self):
        for source,kind in [('x =','syntax'),('import os','unsupported'),('x="a" "b"','unsupported')]:
            self.assertEqual(check_python_mission('python-02',source)[0]['criterion'],kind)
        with patch('apps.learning.python_syntax.ast.parse',side_effect=AssertionError('must not parse')):
            with self.assertRaises(PythonRejected):compile_program('python-07',' '*8193)

    def test_range_iteration_return_and_no_counter_reset_in_helper(self):
        result=run_model('python-07','total=0\nfor i in range(5,0,-2):\n    total+=i\nprint(total)')
        self.assertEqual(result['snapshot']['stdout'],[9])
        self.assertEqual(result['iterations'],3)
        for source in ('for i in range(0,5,0):\n    print(i)','for i in range(33):\n    print(i)'):
            with self.assertRaises(PythonRejected):run_model('python-07',source,trace=False)
        result=run_model('python-07','def f():\n    for i in range(32):\n        return i\n    return -1\nprint(f())')
        self.assertEqual(result['iterations'],1)
        self.assertEqual(result['snapshot']['stdout'],[0])
        source='def f():\n    for j in range(31):\n        len("")\nfor i in range(32):\n    f()'
        self.assertEqual(run_model('python-07',source,trace=False)['iterations'],1024)
        with self.assertRaises(PythonRejected) as caught:run_model('python-07',source+'\nf()',trace=False)
        self.assertEqual(caught.exception.resource,'iterations')
        with self.assertRaises(PythonRejected) as caught:run_model('python-07','def f():\n    for j in range(1):\n        for k in range(1):\n            len("")\nfor i in range(1):\n    f()',trace=False)
        self.assertEqual(caught.exception.resource,'loop_depth')

    def test_rejected_nested_evaluation_releases_frames_and_temporaries(self):
        program=compile_program('python-07','def f():\n    return 1//0\nprint([0][f()])')
        machine=Machine(program,trace=False)
        with self.assertRaises(PythonRejected):machine.start()
        self.assertEqual((machine.frames,machine.temporaries,machine.iterables,machine.loop_depth),([],[],[],0))


class PythonPublicationTests(TestCase):
    def setUp(self):
        # Test-only lab registration proves transaction/progress behavior;
        # it is not evidence that resource/native/browser acceptance passed.
        registration=patch.dict(VALIDATORS)
        registration.start()
        self.addCleanup(registration.stop)
        for name in ('seed_learning_catalog','publish_wave31','publish_intro_missions','publish_html_island','publish_css_kingdom','publish_javascript_city'):command(name)

    def snapshot(self):
        return [list(m.objects.order_by('pk').values()) for m in (Challenge,Lesson,Challenge.prerequisites.through,Attempt,AttemptReplay,MissionCompletion)]

    def test_atomic_dry_repeat_all_publishers_and_catalog28(self):
        original=self.snapshot()
        command('publish_python_universe',dry_run=True)
        self.assertEqual(self.snapshot(),original)
        command('publish_python_universe')
        self.assertEqual(len(public_missions()),28)
        old_ids=[r['id'] for r in original[0]]
        self.assertEqual(list(Challenge.objects.filter(pk__in=old_ids).order_by('pk').values()),original[0])
        full=self.snapshot()
        for name in ('publish_python_universe','publish_intro_missions','seed_learning_catalog','publish_wave31','publish_html_island','publish_css_kingdom','publish_javascript_city'):
            command(name)
            self.assertEqual(self.snapshot(),full,name)
        for p in python_packets():self.assertEqual(self.client.get('/api/challenges/'+p['mission']['id']+'/').json(),p['mission'])
        self.assertEqual(Challenge.objects.get(mission_id='python-01').content_version,1)

    def test_last_validator_failure_drift_and_dry_run_roll_back(self):
        old=self.snapshot()
        with patch.dict(VALIDATORS,{('python-07',1):None}):
            with self.assertRaises(CommandError):command('publish_python_universe')
        self.assertEqual(self.snapshot(),old)
        command('publish_python_universe')
        for mission,field,value in [('python-01','title','owner edit'),('python-05','validation_rules',{'x':True}),('python-07','content_version',2)]:
            obj=Challenge.objects.get(mission_id=mission)
            previous=getattr(obj,field)
            Challenge.objects.filter(pk=obj.pk).update(**{field:value})
            before=self.snapshot()
            with self.assertRaises(CommandError):command('publish_python_universe')
            self.assertEqual(self.snapshot(),before)
            Challenge.objects.filter(pk=obj.pk).update(**{field:previous})


class PythonProgressTests(TestCase):
    def setUp(self):
        PythonPublicationTests.setUp(self)
        self.client=Client(enforce_csrf_checks=True)
        self.token=self.client.get('/api/csrf/').json()['csrf_token']
        self.client.post('/api/guest-session/','{}',content_type='application/json',HTTP_X_CSRFTOKEN=self.token)
        self.sources={p['mission']['id']:p['reference_solution'] for p in python_packets()}
        self.sources['python-01']='print("Привет, Python!")'
        self.assertTrue(self.post('python-01').json()['passed'])
        self.old=[list(m.objects.order_by('pk').values()) for m in (Attempt,AttemptReplay,MissionCompletion)]
        command('publish_python_universe')

    def test_outer_body_boundary65536_and65537_is_fail_closed(self):
        # Complete C-02 prerequisites through the real Attempt API first.
        for n in range(2,7):self.assertTrue(self.post(f'python-0{n}').json()['passed'])
        payload=json.dumps({'code':self.sources['python-07'],'content_version':1})
        raw=payload+' '*(65536-len(payload.encode('utf-8')))
        result=self.client.post('/api/challenges/python-07/attempts/',raw,content_type='application/json',HTTP_X_CSRFTOKEN=self.token,HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()))
        self.assertEqual(result.status_code,201)
        self.assertTrue(result.json()['passed'])
        before=MissionCompletion.objects.count()
        result=self.client.post('/api/challenges/python-07/attempts/',raw+' ',content_type='application/json',HTTP_X_CSRFTOKEN=self.token,HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()))
        self.assertEqual(result.status_code,413)
        self.assertEqual(MissionCompletion.objects.count(),before)

    def post(self,mission,code=None,version=1,key=None,**extra):
        return self.client.post(f'/api/challenges/{mission}/attempts/',json.dumps(dict(code=self.sources[mission] if code is None else code,content_version=version,**extra)),
            content_type='application/json',HTTP_X_CSRFTOKEN=self.token,HTTP_ORIGIN='http://testserver',HTTP_IDEMPOTENCY_KEY=str(key or uuid.uuid4()))

    def test_guest_unlock_independent_paths_progress_replay_and_ownership(self):
        self.assertEqual([list(m.objects.order_by('pk').values()) for m in (Attempt,AttemptReplay,MissionCompletion)],self.old)
        self.assertEqual(self.post('python-05').status_code,403)
        for mission in ('python-04','python-06'):
            self.assertTrue(self.post(mission).json()['passed'])
        self.assertEqual(self.post('python-05').status_code,403)
        for mission in ('python-02','python-05'):
            self.assertTrue(self.post(mission).json()['passed'])
        self.assertEqual(self.post('python-07').status_code,403)
        for mission in ('python-03','python-07'):
            self.assertTrue(self.post(mission).json()['passed'])
        key=uuid.uuid4()
        first,replay=self.post('python-07',key=key),self.post('python-07',key=key)
        self.assertEqual((first.status_code,replay.status_code),(201,200))
        self.assertEqual(first.json(),replay.json())
        self.assertEqual(self.post('python-07',code=self.sources['python-07']+' ',key=key).status_code,409)
        progress=self.client.get('/api/progress/').json()
        self.assertEqual(len(progress['missions']),28)
        self.assertEqual(sum(m['state']=='completed' for m in progress['missions'] if m['mission_id'].startswith('python-')),7)
        self.assertEqual(list(MissionCompletion.objects.filter(mission_id='python-01').values()),self.old[2])
        other=Client(enforce_csrf_checks=True)
        token=other.get('/api/csrf/').json()['csrf_token']
        other.post('/api/guest-session/','{}',content_type='application/json',HTTP_X_CSRFTOKEN=token)
        response=other.post('/api/challenges/python-07/attempts/',json.dumps({'code':self.sources['python-07'],'content_version':1}),content_type='application/json',HTTP_X_CSRFTOKEN=token,HTTP_IDEMPOTENCY_KEY=str(key))
        self.assertEqual(response.status_code,403)

    def test_limits_forgery_csrf_origin_do_not_create_completion_or_trace_records(self):
        before=MissionCompletion.objects.count()
        self.assertEqual(self.post('python-02',version=2).status_code,409)
        for key in ('owner','passed','trace','snapshot','arguments'):
            self.assertEqual(self.post('python-02',**{key:True}).status_code,400)
        self.assertEqual(self.post('python-02',code='x'*32769).status_code,413)
        result=self.post('python-02',code='x'*8193)
        self.assertFalse(result.json()['passed'])
        self.assertEqual(result.json()['feedback'][0]['criterion'],'complexity')
        self.assertEqual(MissionCompletion.objects.count(),before)
        for n in range(2,8):
            path=f'/api/challenges/python-0{n}/attempts/'
            self.assertEqual(self.client.post(path,'{}',content_type='application/json').status_code,403)
            self.assertEqual(self.client.post(path,'{}',content_type='application/json',HTTP_X_CSRFTOKEN=self.token,HTTP_ORIGIN='https://evil.invalid').status_code,403)
        self.assertTrue(all('trace' not in row for row in AttemptReplay.objects.values_list('response',flat=True)))


class PythonAcceptanceGateTests(TestCase):
    def setUp(self):
        for name in ('seed_learning_catalog','publish_wave31','publish_intro_missions','publish_html_island','publish_css_kingdom','publish_javascript_city'):command(name)

    def test_approved_registry_publishes28_without_test_registration(self):
        old=list(Challenge.objects.order_by('pk').values())
        command('publish_python_universe',dry_run=True)
        self.assertEqual(list(Challenge.objects.order_by('pk').values()),old)
        command('publish_python_universe')
        self.assertEqual(len(public_missions()),28)
        self.assertEqual(Challenge.objects.filter(mission_id__startswith='python-',is_published=True).count(),7)
        for row in old:self.assertEqual(Challenge.objects.filter(pk=row['id']).values().get(),row)
        published=list(Challenge.objects.order_by('pk').values())
        command('publish_python_universe')
        self.assertEqual(list(Challenge.objects.order_by('pk').values()),published)
        self.assertEqual(self.client.get('/api/challenges/python-02/').status_code,200)

    def test_missing_validator_still_blocks_publication_without_writes(self):
        before=list(Challenge.objects.order_by('pk').values())
        with patch.dict(VALIDATORS,{('python-07',1):None}):
            with self.assertRaisesMessage(CommandError,'registry incomplete'):command('publish_python_universe')
        self.assertEqual(list(Challenge.objects.order_by('pk').values()),before)
        self.assertEqual(len(public_missions()),22)

    def test_historical_progress_all22_missions_is_unchanged(self):
        # Synthetic historical records in this disposable test DB, not learner
        # records from a working installation or a replacement for API grading.
        client=Client(enforce_csrf_checks=True)
        token=client.get('/api/csrf/').json()['csrf_token']
        client.post('/api/guest-session/','{}',content_type='application/json',HTTP_X_CSRFTOKEN=token)
        actor=GuestActor.objects.get()
        for challenge in Challenge.objects.filter(is_published=True):
            attempt=Attempt.objects.create(actor=actor,mission_id=challenge.mission_id,content_version=challenge.content_version,passed=True,feedback=[],code_digest='a'*64)
            MissionCompletion.objects.create(actor=actor,mission_id=challenge.mission_id,content_version=challenge.content_version,attempt=attempt)
            AttemptReplay.objects.create(actor=actor,mission_id=challenge.mission_id,key=uuid.uuid4(),fingerprint='b'*64,response={'passed':True,'historical':True},expires_at=timezone.now()+timedelta(hours=1))
        self.assertEqual(MissionCompletion.objects.count(),22)
        before=[list(model.objects.order_by('pk').values()) for model in (Attempt,AttemptReplay,MissionCompletion)]
        command('publish_python_universe')
        for name in ('seed_learning_catalog','publish_wave31','publish_intro_missions','publish_html_island','publish_css_kingdom','publish_javascript_city','publish_python_universe'):command(name)
        self.assertEqual([list(model.objects.order_by('pk').values()) for model in (Attempt,AttemptReplay,MissionCompletion)],before)

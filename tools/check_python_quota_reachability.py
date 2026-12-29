"""Prove redundant-bound source N+1 impossibility without relaxing any quota.

Success means the proof/observations agree. It is NOT runtime acceptance.
No eval/exec/native execution of source; existing typed data models only.
"""
import json
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning.python_bounded import Machine,compile_program,run_model
from apps.learning.python_syntax import LIMITS,PythonRejected,bound
from time import perf_counter

# A separate exact8192-fuel source that also fits the complete500ms attempt.
# The original loop-heavy8192fuel benchmark is retained unchanged elsewhere.
NAME='x'*32
SOURCE=NAME+'="'+'a'*125+'"\nfor iiiii in range(31):\n    if '+NAME+'=='+NAME+':\n        y=0'


def main():
    assert LIMITS['string']==128 and LIMITS['string_bytes']==512
    assert LIMITS['fixtures']==16 and LIMITS['steps']==8192
    assert LIMITS['attempt_steps']==131072
    # UTF-8 encodes every valid Unicode scalar using at most four bytes.
    intervals=[(0,0x7f,1),(0x80,0x7ff,2),(0x800,0xd7ff,3),
               (0xe000,0xffff,3),(0x10000,0x10ffff,4)]
    for first,last,size in intervals:
        assert len(chr(first).encode('utf-8'))==size
        assert len(chr(last).encode('utf-8'))==size
    maximum_bytes=4*LIMITS['string']
    assert maximum_bytes==LIMITS['string_bytes']
    text='\U0001f600'*128
    assert len(text)==128 and len(text.encode('utf-8'))==512
    sources=['x="'+text+'"','x="'+text+'a"']
    positive=run_model('python-07',sources[0],trace=False)
    assert len(positive['snapshot']['values']['x'].encode('utf-8'))==512
    errors=[]
    try:run_model('python-07',sources[1],trace=False)
    except PythonRejected as error:
        errors.append(dict(kind=error.kind,resource=error.resource,value=error.value,limit=error.limit))
    else:raise AssertionError('Oversized source string accepted')
    assert errors==[dict(kind='complexity',resource='string',value=129,limit=128)]
    cases=[dict(mission='python-07',code=code,options={'trace':False},diagnostic=True) for code in sources]
    client=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(cases),
        text=True,encoding='utf-8',capture_output=True,check=True,timeout=15)
    actual=json.loads(client.stdout)
    assert actual[0]['status']=='ok'
    assert actual[1]==dict(status='complexity',resource='string',value=129,limit=128)
    # Actual compiled source reaches8192 per fixture and131072 across16 runs.
    # This is a trusted resource harness, not an extension to published rubrics.
    attempt_started=perf_counter()
    program=compile_program('python-07',SOURCE)
    total=0
    steps=[]
    for fixture in range(1,17):
        bound('fixtures',fixture)
        machine=Machine(program,trace=False,attempt_deadline=attempt_started+.5).start()
        machine.capture()
        assert machine.steps==8192
        total+=machine.steps
        bound('attempt_steps',total)
        steps.append(machine.steps)
    assert total==LIMITS['fixtures']*LIMITS['steps']==LIMITS['attempt_steps']
    try:run_model('python-07',SOURCE.replace('for iiiii in','for iiiiii in'),trace=False)
    except PythonRejected as error:
        assert error.resource=='steps' and error.value==8193
        fuel_rejection=dict(resource=error.resource,value=error.value,limit=error.limit)
    else:raise AssertionError('8193-fuel fixture accepted')
    # Any positive sum above131072 needs >16 summands or a summand >8192.
    # N+1 cannot satisfy the other two guards, irrespective of the program.
    report=dict(status='PASS_OWNER_APPROVED_DERIVED_QUOTA_PROOF',
        source_execution='Typed data models only; no native source execution',
        limits_changed=False,publication='Pending complete runtime acceptance',
        string_bytes=dict(limit=512,positive_source_scalars=128,positive_utf8_bytes=512,
            next_source_scalars=129,next_source_utf8_bytes=513,
            observed_server_client_rejection=errors[0],
            proof='For every valid scalar string s: utf8_bytes(s) <=4*scalar_count(s) <=4*128=512. Therefore513 bytes with <=128 scalars does not exist.'),
        attempt_steps=dict(limit=131072,positive_fixture_steps=steps,positive_total=total,
            source=SOURCE,elapsed_attempt_ms=(perf_counter()-attempt_started)*1000,
            all_fixture_and_attempt_clock_guards_enabled=True,source_n_plus_one_rejection=fuel_rejection,
            proof='For F<=16 fixtures and each nonnegative fuel_i<=8192, sum(fuel_i)<=16*8192=131072. A total131073 requires violating fixture count or per-fixture fuel first.'),
        owner_approved_rule='Owner explicitly approved implication proof + reachable source N + direct guard N/N+1 + actual source N+1 rejection identifying the applicable guard for proven redundant quotas. Numerical caps and protections unchanged.')
    target=ROOT/'docs/final-sprint/evidence/final06b-quota-reachability-blocker.json'
    target.write_text(json.dumps(report,indent=2)+'\n','utf-8')
    print(json.dumps(report,indent=2))


if __name__=='__main__':main()

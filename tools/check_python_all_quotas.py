"""Complete quota evidence index under the owner-approved redundancy rule."""
import json
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning.python_syntax import LIMITS,PythonRejected,preflight,bound
from check_python_resources import boundary_cases
from check_python_remaining_resources import cases as remaining_cases,run,byte_string


def source_padding(prefix,total):
    n=total-len(prefix.encode('utf-8'))
    return prefix+(' '*511+'\n')*(n//512)+' '*(n%512)


def all_cases():
    cases=boundary_cases()+remaining_cases()
    # Normalise the earlier resource suite's descriptions to common records.
    for c in cases:
        c.setdefault('stage','run');c.setdefault('diagnostic',True)
        if 'expected' in c and c['expected']=='complexity':c['expected']=c['resource']
    def pair(name,n,np,stage='preflight',expected=None):
        for suffix,code in [('N',n),('N+1',np)]:cases.append(dict(id=name+'-'+suffix,mission='python-07',code=code,stage=stage,general=True,diagnostic=True,options={'trace':False},expected='ok' if suffix=='N' else expected or name))
    pair('source',source_padding('x="\U0001f600"\n',8192),source_padding('x="\U0001f600"\n',8193))
    pair('scalars',source_padding('x=0\n',8192),source_padding('x=0\n',8193))
    pair('line','x=0'+' '*509,'x=0'+' '*510)
    pair('lines','x=0\n'+'\n'*127,'x=0\n'+'\n'*128)
    tokens=('x = '+'('*11+'1'+')'*11+'\n')*39+'x = (((0)))\n'
    assert preflight(tokens)['tokens']==1024
    pair('tokens',tokens,tokens.replace('(((0)))','(((+0)))'))
    pair('comments','#'+'x'*511+'\n#'+'x'*511,'#'+'x'*511+'\n#'+'x'*511+'\n#')
    pair('nesting','x='+'('*12+'0'+')'*12,'x='+'('*13+'0'+')'*13)
    def nested(n):return '\n'.join('    '*i+'if True:' for i in range(n))+'\n'+'    '*n+'x=0'
    pair('indent',nested(8),nested(9))
    def balanced(n):return '1' if n==1 else '('+balanced(n//2)+'+'+balanced(n-n//2)+')'
    pair('operators','x='+balanced(32),'x='+balanced(33))
    pair('unary','x='+'- '*8+'1','x='+'- '*9+'1')
    def elifs(n):return 'if False:\n    x=0\n'+''.join('elif False:\n    x=0\n' for _ in range(n))+'else:\n    x=0'
    pair('elif_chain',elifs(8),elifs(9))
    logical='if True:\n    x=0\nelse:\n    x=0\n'
    pair('logical',logical*16,logical*16+'x=0')
    pair('identifier','x'*32+'=0','x'*33+'=0')
    pair('digits','x=1000000','x=10000000')
    pair('string','x="'+'a'*128+'"','x="'+'a'*129+'"')
    pair('string_bytes','x="'+'\U0001f600'*128+'"','x="'+'\U0001f600'*128+'a"',expected='string')
    pair('statements','if True: x=0\n'*32,'if True: x=0\n'*32+'x=0',stage='compile')
    def calls(n):
        return '\n'.join('def f'+str(i)+'():\n    return '+('f'+str(i+1)+'()' if i<n-1 else '0') for i in range(n))
    pair('calls',calls(4),calls(5),stage='compile',expected='functions')
    pair('loop_depth','for i in range(1):\n    for j in range(1):\n        len("")','for i in range(1):\n    for j in range(1):\n        for k in range(1):\n            len("")',stage='compile')
    # Each list has32 scalar ints. The last print's UTF-8 size tunes visible
    # output, without overflowing any string, collection or byte quota.
    names='abcdefghijkl'
    output='\n'.join(n+'=[]' for n in names)
    overrides={n:[-1000000]*32 for n in names}
    _,peak=run(output,{'overrides':overrides})
    payload=4096-peak['output']-2-512
    assert 1<=payload<512,payload
    for suffix,n in [('N',payload),('N+1',payload+1)]:
        cases.append(dict(id='output-'+suffix,mission='python-07',code=output+'\nprint('+json.dumps(byte_string(512),ensure_ascii=False)+')\nprint('+json.dumps(byte_string(n),ensure_ascii=False)+')',stage='run',general=True,diagnostic=True,options={'overrides':overrides,'trace':False},expected='ok' if suffix=='N' else 'output',n=4096 if suffix=='N' else None))
    trace_source='\n'.join(n+'=[]' for n in 'abcd')+'\nfor i in range(31):\n    i=10\nfor i in range(23):\n    i=0'
    trace_inputs={n:[-1000000]*32 for n in 'abcd'}
    trace_inputs['a'][:6]=[0]*6;trace_inputs['a'][6]=-100000
    for suffix,extra in [('N',''),('N+1','\ni=10')]:
        cases.append(dict(id='trace-'+suffix,mission='python-07',code=trace_source+extra,stage='run',general=True,diagnostic=True,options={'overrides':trace_inputs,'trace':True},expected='ok' if suffix=='N' else 'trace',n=65536 if suffix=='N' else None))
    return cases


def main():
    cases=all_cases();server=[];index={}
    for c in cases:
        resource=c['id'].removesuffix('-N+1').removesuffix('-N')
        if c['stage']=='run':actual,peak=run(c['code'],c['options'],track=(resource,) if resource not in ('steps','iterations','trace','snapshots') and c['expected']=='ok' else ())
        else:
            peak={}
            try:
                from apps.learning.python_bounded import compile_program
                metrics=preflight(c['code']) if c['stage']=='preflight' else compile_program(c['mission'],c['code'],general=c.get('general',False))['metrics']
                actual=dict(status='ok',model=metrics)
            except PythonRejected as e:actual=dict(status=e.kind,resource=getattr(e,'resource',None),value=getattr(e,'value',None),limit=getattr(e,'limit',None))
        if c['expected']=='ok':
            assert actual['status']=='ok',(c['id'],actual)
            if c.get('n') is not None:assert peak[resource]==c['n'],(c['id'],peak)
        else:
            assert actual['status']=='complexity' and actual['resource']==c['expected'],(c['id'],actual)
            if c['expected']==resource:assert actual['value']==LIMITS[resource]+1,(c['id'],actual)
        index.setdefault(resource,[]).append(dict(id=c['id'],status=actual['status'],rejecting_guard=actual.get('resource'),value=actual.get('value'),peak=peak.get(resource),stage=c['stage']))
        server.append(actual)
    client=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(cases),text=True,encoding='utf-8',capture_output=True,check=True,timeout=120)
    for c,a,b in zip(cases,server,json.loads(client.stdout),strict=True):assert a==b,(c['id'],a,b)
    # Additional derived/configuration caps are proven explicitly, never marked
    # as independently reachable source N+1. All direct guards retain N/N+1 tests.
    from check_python_quota_reachability import main as reachability
    reachability()
    for name,limit in LIMITS.items():
        assert bound(name,limit)==limit
        try:bound(name,limit+1)
        except PythonRejected as e:assert e.resource==name and e.value==limit+1
        else:raise AssertionError(name)
    index['fixtures']=[dict(status='CONFIGURATION_BOUNDARY',N=16,NP1=17,proof='Trusted fixture harness invokes the same mandatory pre-fixture guard; source cannot add or alter server fixture lists.')]
    index['attempt_steps']=[dict(status='DERIVED',proof='F<=16 and every fuel_i<=8192 imply sum<=131072. Executable proof reachesN with16actual8192fuel machines and checks all direct guards.')]
    # Snapshot wire overhead uses JSON for all state/return; only stdout uses raw
    # visible bytes. Escaping a permitted scalar can add at most one byte. Across
    # <=16prints of <=128scalars the extra is <=2048, plus quotes/envelope.
    from apps.learning.python_bounded import wire
    envelope=len(wire(dict(stdout=[],values={},locals={},returned=None)))
    wire_upper=4096+envelope-10+(1+2*16+16*128)+4
    assert wire_upper<8192
    # An8193-byte encoded list attempts this guard but also exceeds visible
    # output. There is no accepted8192-byte public snapshot under the other caps.
    overflow=[byte_string(512)]*15+[byte_string(464)]
    actual,_=run('a=[]',{'overrides':{'a':overflow}})
    assert (actual['status'],actual['resource'],actual['value'])==('complexity','wire',8193),actual
    index['wire']=[dict(status='DERIVED',N_reachable=False,upper_bound=wire_upper,proof='For accepted snapshots: visible JSON state/return<=4096; stdout escaping adds <=16*128 bytes, plus <=32quote bytes and fixed envelope. Encoded snapshot is strictly below8192. Controls/bidi are forbidden; only newline/backslash/quote escaping expands allowed strings.',source_np1_rejection=actual)]
    for name,proof in {
        'scalars':'Every UTF-8 scalar takes at least1byte, so source_bytes<=8192 implies scalars<=8192. ASCII source reachesN; N+1 is rejected at the first scalar guard.',
        'digits':'A canonical decimal integer with8digits is >=10000000, which exceeds the1000000magnitude cap. Literal1000000 reaches7digits;8digits is rejected by the earlier digit guard.',
        'calls':'An acyclic graph of <=4functions has a path with <=4distinct function nodes. Four-function source reachesN; a fifth-function path is rejected by the function-count guard.',
        'string_bytes':'Every valid scalar encodes in <=4UTF-8 bytes;128scalars imply <=512bytes. SourceN and next source rejection are in the executable derived-quota proof.'}.items():index[name].append(dict(status='DERIVED_OWNER_APPROVED',proof=proof))
    guard_cases=[dict(stage='guard',resource=k,value=v+delta,diagnostic=True) for k,v in LIMITS.items() for delta in (0,1)]
    checked=json.loads(subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(guard_cases),text=True,encoding='utf-8',capture_output=True,check=True,timeout=15).stdout)
    for c,a in zip(guard_cases,checked,strict=True):
        n=LIMITS[c['resource']]
        assert a==(dict(status='ok',model=n) if c['value']==n else dict(status='complexity',resource=c['resource'],value=n+1,limit=n)),(c,a)
    assert set(index)==set(LIMITS),(set(LIMITS)-set(index),set(index)-set(LIMITS))
    # Mission07 has an additional approved2-function restriction, independent
    # of the general P-A4-function engine harness used for resource peaks.
    packet=json.loads((ROOT/'docs/learning/final-06/python-07-v1.json').read_text('utf-8'))
    two=packet['reference_solution'].replace('def plan_trip(','def helper(')+'\ndef plan_trip(a,b,c):\n    return helper(a,b,c)'
    profile_cases=[dict(mission='python-07',code=two,stage='compile',diagnostic=True),dict(mission='python-07',code=two+'\ndef unused():\n    return 0',stage='compile',diagnostic=True)]
    expected=[]
    from apps.learning.python_bounded import compile_program
    for c in profile_cases:
        try:expected.append(dict(status='ok',model=compile_program(c['mission'],c['code'])['metrics']))
        except PythonRejected as e:expected.append(dict(status=e.kind,resource=getattr(e,'resource',None),value=getattr(e,'value',None),limit=getattr(e,'limit',None)))
    assert expected[0]['status']=='ok' and expected[1]['status']=='complexity',expected
    profile_client=json.loads(subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(profile_cases),text=True,encoding='utf-8',capture_output=True,check=True,timeout=15).stdout)
    assert expected==profile_client
    report=dict(status='PASS_ALL_QUOTA_EVIDENCE',owner_rule='Explicitly approved redundant-bound implication/sourceN/direct-guard/source-rejection rule',limits=LIMITS,source_cases=len(cases),published07_function_source_pair={'N':2,'NP1':3,'server_client':'PASS'},exact_model_parity=True,quotas=index,limits_modified=False)
    (ROOT/'docs/final-sprint/evidence/final06b-all-quotas.json').write_text(json.dumps(report,indent=2)+'\n','utf-8')
    (ROOT/'.wave30-qa/final06b-all-quota-cases.json').write_text(json.dumps(cases,ensure_ascii=False),'utf-8')
    print(f'PASS all{len(index)}quotas; {len(cases)}source cases; exact independent parity; derived/configuration caps explicitly classified')


if __name__=='__main__':main()

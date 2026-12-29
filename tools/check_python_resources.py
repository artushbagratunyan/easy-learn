"""Exact diagnostic resource pairs; distinguishes checks from reachability proof."""
import json
from pathlib import Path
import subprocess
import sys
from time import perf_counter

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning.python_bounded import compile_program,run_model
from apps.learning.python_syntax import LIMITS,PythonRejected,bound


def boundary_cases():
    def pair(resource,n,np,stage='compile',general=False,trace=False):
        return [dict(id=f'{resource}-{side}',mission='python-07',code=code,stage=stage,
            general=general,options={'trace':trace},diagnostic=True,
            expected='ok' if side=='N' else 'complexity',resource=resource)
            for side,code in [('N',n),('N+1',np)]]
    def functions(count):return '\n'.join(f'def f{i}():\n    return 0' for i in range(count))
    def bindings(extra=False):
        result=[]
        for f in range(4):
            result.append(f'def f{f}(a,b,c):')
            result.extend(f'    x{i}=0' for i in range(12+(extra and f==0)))
            result.append('    return a')
        return '\n'.join(result)
    iteration='for i in range(32):\n    for j in range(31):\n        len("")'
    fuel='for i in range(32):\n    for j in range(25):\n        len("")\n        len("")\n        len("")\nprint(0)\nprint(0)\nprint(0)'
    cases=[]
    cases+=pair('nodes','len(0+0)\n'*63+'len([0])','len(0+0)\n'*63+'len([0,0])')
    cases+=pair('depth','x='+'+'.join(['0']*14),'x='+'+'.join(['0']*15))
    cases+=pair('bindings','\n'.join(f'x{i}=0' for i in range(16)),'\n'.join(f'x{i}=0' for i in range(17)))
    cases+=pair('functions',functions(4),functions(5),general=True)
    cases+=pair('total_bindings',bindings(),bindings(True),general=True)
    cases+=pair('parameters','def f(a,b,c):\n    return a','def f(a,b,c,d):\n    return a')
    cases+=pair('integer','x=999999+1','x=1000000+1',stage='run')
    cases+=pair('collection','x=['+','.join(['0']*32)+']','x=['+','.join(['0']*33)+']',stage='run')
    cases+=pair('collection','x=range(32)','x=range(33)',stage='run')
    cases+=pair('stdout','print(0)\n'*16,'print(0)\n'*17,stage='run')
    cases+=pair('iterations',iteration,iteration+'\nfor k in range(1):\n    len("")',stage='run')
    # Longer identifier costs one additional charged scalar during serialization.
    cases+=pair('steps',fuel,fuel.replace('for i in','for ii in'),stage='run')
    cases+=pair('snapshots','for i in range(32):\n    len("")\nfor j in range(31):\n    len("")','for i in range(32):\n    len("")\nfor j in range(32):\n    len("")',stage='run',trace=True)
    return cases


def main():
    # Check every counter's exact inclusive comparison without changing any cap.
    # This does NOT prove that every cap is independently reachable from source.
    for name,n in LIMITS.items():
        assert bound(name,n)==n
        try:bound(name,n+1)
        except PythonRejected as error:
            assert (error.kind,error.resource,error.value,error.limit)==('complexity',name,n+1,n)
        else:raise AssertionError(name)
    cases=boundary_cases()
    native=[];times=[]
    for case in cases:
        started=perf_counter()
        try:
            if case['stage']=='compile':model=compile_program(case['mission'],case['code'],general=case['general'])['metrics']
            else:model=run_model(case['mission'],case['code'],**case['options'])
            actual=dict(status='ok',model=model)
        except PythonRejected as error:
            actual=dict(status=error.kind,resource=getattr(error,'resource',None),value=getattr(error,'value',None),limit=getattr(error,'limit',None))
        times.append((perf_counter()-started)*1000)
        assert actual['status']==case['expected'],(case['id'],actual)
        if case['expected']!='ok':assert (actual['resource'],actual['value'],actual['limit'])==(case['resource'],LIMITS[case['resource']]+1,LIMITS[case['resource']]),(case['id'],actual)
        if case['id']=='steps-N':assert actual['model']['steps']==8192
        if case['id']=='iterations-N':assert actual['model']['iterations']==1024
        if case['id']=='snapshots-N':assert len(actual['model']['trace'])==64
        native.append(actual)
    child=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(cases),text=True,encoding='utf-8',capture_output=True,check=True,timeout=30)
    client=json.loads(child.stdout)
    for case,server,actual in zip(cases,native,client,strict=True):assert server==actual,(case['id'],server,actual)
    evidence=dict(status='PASS_COMPONENT_RESOURCE_GATE',counter_primitive_pairs=len(LIMITS),
        independent_source_pairs=len(cases)//2,source_cases=len(cases),
        exact_client_server_parity=True,limits_modified=False,production_clock_enabled=True,
        max_parse_fixture_ms=round(max(times),3),covered_cases=[c['id'] for c in cases],
        remaining='This13-pair component is not complete acceptance alone. Combine with check_python_all_quotas.py, heap oracle, worst allocation and browser gates; primitive pairs are not source reachability evidence.')
    (ROOT/'docs/final-sprint/evidence/final06b-resource-gate.json').write_text(json.dumps(evidence,indent=2)+'\n','utf-8')
    print(json.dumps(evidence,indent=2))


if __name__=='__main__':main()

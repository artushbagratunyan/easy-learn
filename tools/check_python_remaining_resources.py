"""Remaining source-level resource corpus; trusted general P-A harness only."""
import json
from pathlib import Path
import subprocess
import sys
from contextlib import nullcontext
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning import python_bounded as model
from apps.learning.python_syntax import PythonRejected,LIMITS


def bank():
    source=['def make():','    return ['+','.join(['0']*32)+']']
    for name,next_name in [('f1',None),('f0','f1'),('plan_trip','f0')]:
        source+=['def '+name+'(a,b,c):']
        names=(['a','b','c'] if name=='plan_trip' else [])+[f'x{i}' for i in range(13)]
        source+=['    '+n+'=make()' for n in names]
        source+=['    return '+next_name+'(make(),make(),make())'] if next_name else ['    len(make())','    return 0']
    source+=['g'+str(i)+'=make()' for i in range(12)]
    return '\n'.join(source)


def run(code,options=None,*,track=('memory','live_bytes','output','objects','slots')):
    options=options or {}
    maxima={};original=model.bound
    def observe(name,value):
        if name in track:maxima[name]=max(maxima.get(name,0),value)
        return original(name,value)
    try:
        with patch.object(model,'bound',observe) if track else nullcontext():
            p=model.compile_program('python-07',code,general=True)
            m=model.Machine(p,options.get('overrides'),trace=options.get('trace',False)).start()
            returned=None
            if 'arguments' in options:returned=m.invoke('plan_trip',[m.input(v,f'arg{i}') for i,v in enumerate(options['arguments'])])
            snapshot=m.capture(returned)
            maxima.update(steps=m.steps,iterations=m.iterations,snapshots=len(m.trace),trace=m.trace_bytes)
            result=dict(status='ok',model=dict(snapshot=snapshot,trace=m.trace,steps=m.steps,iterations=m.iterations,metrics=p['metrics']))
    except PythonRejected as e:
        result=dict(status=e.kind,resource=getattr(e,'resource',None),value=getattr(e,'value',None),limit=getattr(e,'limit',None))
    return result,maxima


def byte_string(n):
    return '\U0001f600'*(n//4)+{0:'',1:'a',2:'\u00a0',3:'\u0800'}[n%4]


def memory_source(writes):
    names=[chr(97+i)*32 for i in range(14)]
    def balanced(items):return items[0] if len(items)==1 else '('+balanced(items[:len(items)//2])+'+\n'+balanced(items[len(items)//2:])+')'
    lines=[name+'=0' for name in names]
    lines += [names[-1]+'='+balanced(names),'for i in range(32):','    for j in range('+str(writes//32)+'):','        '+names[-1]+'='+names[-1]]
    if writes%32:lines+=['for i in range('+str(writes%32)+'):','    '+names[-1]+'='+names[-1]]
    return '\n'.join(lines)


def cases():
    result=[]
    def add(name,code,options=None,expected='ok',n=None):
        result.append(dict(id=name,mission='python-07',code=code,options={'trace':False,**(options or {})},general=True,diagnostic=True,expected=expected,n=n))
    source=bank()
    add('objects-N',source.replace('len(make())','print([0][0])'),{'arguments':[[0]*32 for _ in range(3)]},n=64)
    add('objects-N+1',source.replace('len(make())','print([0][make()[0]])'),{'arguments':[[0]*32 for _ in range(3)]},expected='objects')
    add('slots-N',source,{'arguments':[{str(i):0 for i in range(17)},[0]*31,[0]*31]},n=2048)
    add('slots-N+1',source,{'arguments':[{str(i):0 for i in range(17)},[0]*31,[0]*32]},expected='slots')
    source='def make(s):\n    return ['+','.join(['s']*32)+']\ndef plan_trip(a,b,c):\n    x=make(a)\n    y=make(a)\n    z=make(a)\n    w=make(b)\n    return 0'
    args=[byte_string(512),byte_string(452),'']
    actual,peak=run(source,{'arguments':args})
    assert actual['status']=='ok',actual
    fill=65536-peak['live_bytes'];assert 0<=fill<512,fill
    args[2]=byte_string(fill)
    add('live_bytes-N',source,{'arguments':args},n=65536)
    add('live_bytes-N+1',source,{'arguments':[*args[:2],byte_string(fill+1)]},expected='live_bytes')
    low,high=0,900
    while low+1<high:
        middle=(low+high)//2
        actual,_=run(memory_source(middle),track=())
        if actual['status']=='ok':low=middle
        else:
            assert actual['resource']=='memory',actual
            high=middle
    source=memory_source(low)
    actual,peak=run(source,track=('memory',));assert actual['status']=='ok',actual
    padding=LIMITS['memory']-peak['memory'];assert padding>=0
    # Whitespace contributes exactly one raw source byte and no AST records.
    # Exact padding independent of final-newline AST locations.
    def add_padding(count):
        return source+'\n'+(' '*511+'\n')*((count-1)//512)+' '*((count-1)%512)
    assert padding>=1
    add('memory-N',add_padding(padding),n=262144)
    add('memory-N+1',add_padding(padding+1),expected='memory')
    return result


def main():
    corpus=cases();server=[];peaks={}
    for c in corpus:
        actual,peak=run(c['code'],c['options']);server.append(actual);peaks[c['id']]=peak
        if c['expected']=='ok':
            assert actual['status']=='ok',(c['id'],actual)
            resource=c['id'].removesuffix('-N');assert peak[resource]==c['n'],(c['id'],peak)
        else:assert (actual['status'],actual['resource'],actual['value'])==('complexity',c['expected'],LIMITS[c['expected']]+1),(c['id'],actual)
    child=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(corpus),text=True,encoding='utf-8',capture_output=True,check=True,timeout=60)
    for c,expected,actual in zip(corpus,server,json.loads(child.stdout),strict=True):assert expected==actual,(c['id'],expected,actual)
    evidence=dict(status='PASS',scope='Source plus trusted fixture inputs; general P-A4functions, not widened published07 profile',cases=[dict(id=c['id'],source=c['code'],options=c['options'],peaks=peaks[c['id']]) for c in corpus],exact_client_server_parity=True,limits_changed=False)
    (ROOT/'docs/final-sprint/evidence/final06b-remaining-resources.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n','utf-8')
    print('PASS independent source N/N+1: objects, slots, live_bytes, memory; exact model parity')


if __name__=='__main__':main()

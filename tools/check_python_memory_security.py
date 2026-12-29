"""Candidate memory/security checks; not all-cap source reachability proof."""
import ast
import json
from pathlib import Path
import sys
import tracemalloc
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning.python_bounded import Machine,compile_program,run_model,wire
from apps.learning.python_syntax import PythonRejected,LIMITS


def rejected(action,resource=None):
    try:action()
    except PythonRejected as error:
        if resource:assert getattr(error,'resource',None)==resource,error.__dict__
    else:raise AssertionError('Expected fail-closed rejection')


def main():
    checks=[]
    machine=Machine(compile_program('python-07','x=0'),trace=False).start()
    baseline=machine.heap()
    # Real heap aggregate path, with a trusted synthetic accounting boundary.
    # This proves inclusive checks/buffer combination, not source reachability.
    machine.trace_bytes=65536
    machine.audit_bytes=LIMITS['memory']-machine.program['memory']-baseline-machine.trace_bytes
    machine.heap()
    machine.audit_bytes+=1
    rejected(machine.heap,'memory')
    checks.append('combined heap/source/AST/audit/trace memory N/N+1 via accounting harness')
    machine=Machine(compile_program('python-07','x=0')).start()
    snapshot=machine.snapshot();size=len(wire(snapshot))
    machine.trace_bytes=LIMITS['trace']-size
    machine.capture();assert machine.trace_bytes==65536
    rejected(machine.capture,'trace')
    checks.append('private trace aggregate exact N and next snapshot rejected')
    returned_machine=Machine(compile_program('python-07','def plan_trip():\n    return [1,2,3]'),trace=False).start()
    returned=returned_machine.invoke('plan_trip',[])
    base=returned_machine.heap()
    projected=len(wire(returned_machine.snapshot(returned)))
    returned_machine.audit_bytes=LIMITS['memory']-returned_machine.program['memory']-base-projected
    # The popped function frame no longer roots its returned collection. The
    # serializer must still include that collection in the live model heap.
    rejected(lambda:returned_machine.snapshot(returned),'memory')
    checks.append('returned collection remains a heap root after function frame pop')
    shared=[1,2]
    a=Machine(compile_program('python-07','x=0'),trace=False)
    first=a.input(shared,'first');alias=a.input(shared,'alias')
    assert first.data is alias.data
    b=Machine(compile_program('python-07','x=0'),trace=False)
    isolated=b.input(shared,'other')
    assert isolated.data is not first.data
    first.data.items[0]=a.scalar(9)
    assert isolated.data.items[0].data==1 and shared==[1,2]
    checks.append('fixture alias graph preserved within run, cloned across runs and from host')
    with patch('apps.learning.python_syntax.ast.parse',side_effect=AssertionError('parser must not run')):
        for source in ('x'*8193,'#'+'x'*1025,'import os','x="\ud800"'):
            rejected(lambda:compile_program('python-07',source))
    checks.append('raw oversized/forbidden/surrogate source rejected before general parser')
    malicious=['import os','print(open("x"))','print(__import__("os"))','x=[1]\nprint(x.__class__)','while True:\n    print(1)','def f():\n    return f()','x=[i for i in range(2)]','x="a"*1000000']
    for source in malicious:rejected(lambda:run_model('python-07',source,trace=False))
    checks.append('host capability/recursion/unbounded syntax corpus fail closed')
    measured=[]
    for number in range(2,8):
        packet=json.loads((ROOT/f'docs/learning/final-06/python-0{number}-v1.json').read_text('utf-8'))
        options={'arguments':[['Port'],{'Port':4},4]} if number==7 else {}
        tracemalloc.start()
        try:run_model(f'python-0{number}',packet['reference_solution'],**options)
        finally:
            peak=tracemalloc.get_traced_memory()[1];tracemalloc.stop()
        assert peak<=8*1024*1024,(number,peak)
        measured.append(peak)
    checks.append('six reference parse+fixture allocation peaks <=8MiB with real guard')
    report=dict(status='PASS_COMPONENT_MEMORY_SECURITY_GATE',checks=checks,
        python_allocation_max_bytes=max(measured),limits_changed=False,
        remaining='This component is combined with all40quota evidence, uncached heap oracle and worst-process/browser allocation gates by check_python_runtime_gate.py. Synthetic accounting tests alone do not replace source evidence. Production concurrency and OS hard quotas are separate deployment scope.')
    (ROOT/'docs/final-sprint/evidence/final06b-memory-security.json').write_text(json.dumps(report,indent=2)+'\n','utf-8')
    print(json.dumps(report,indent=2))


if __name__=='__main__':main()

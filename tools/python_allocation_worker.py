"""Fresh-process peak RSS delta around typed parsing/evaluation, source is data."""
import json
import os
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend'))
from apps.learning.python_bounded import compile_program,Machine
from apps.learning.python_syntax import PythonRejected


def peak_rss():
    if os.name!='nt':
        import resource
        value=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return value if sys.platform=='darwin' else value*1024
    import ctypes
    from ctypes import wintypes
    class Counters(ctypes.Structure):
        _fields_=[('cb',wintypes.DWORD),('faults',wintypes.DWORD)]+[(n,ctypes.c_size_t) for n in ('peak','working','peak_paged','paged','peak_nonpaged','nonpaged','pagefile','peak_pagefile')]
    counters=Counters();counters.cb=ctypes.sizeof(counters)
    method=ctypes.WinDLL('psapi').GetProcessMemoryInfo
    method.argtypes=[wintypes.HANDLE,ctypes.POINTER(Counters),wintypes.DWORD]
    if not method(wintypes.HANDLE(-1),ctypes.byref(counters),counters.cb):raise ctypes.WinError()
    return counters.peak


before=peak_rss()
case=json.load(sys.stdin)
try:
    p=compile_program(case['mission'],case['code'],general=case.get('general',False))
    if case.get('stage') in ('compile','preflight'):
        print(json.dumps(dict(status='ok',peak_rss_delta_bytes=max(0,peak_rss()-before),measurement='Fresh-process parser peak RSS delta')));raise SystemExit(0)
    options=case.get('options',{})
    m=Machine(p,options.get('overrides'),trace=options.get('trace',False)).start()
    returned=m.invoke('plan_trip',[m.input(v,f'arg{i}') for i,v in enumerate(options['arguments'])]) if 'arguments' in options else None
    m.capture(returned);status='ok'
except PythonRejected as error:
    print(json.dumps(dict(status=error.kind,resource=getattr(error,'resource',None),value=getattr(error,'value',None),peak_rss_delta_bytes=max(0,peak_rss()-before))));raise SystemExit(0)
print(json.dumps(dict(status=status,peak_rss_delta_bytes=max(0,peak_rss()-before),measurement='Fresh-process OS peak working-set/RSS delta; includes input decode/parser/evaluator, not logical-byte accounting')))

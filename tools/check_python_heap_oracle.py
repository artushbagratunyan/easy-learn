"""Slow independent logical-heap recomputation; no cached scalar aggregates."""
import json
from pathlib import Path
import sys
from copy import copy
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning import python_bounded as b
from check_python_remaining_resources import bank


def slow(machine,extra=(),replacements=None):
    groups=[machine.globals,*machine.frames]
    roots=[v for group in groups for v in group.values() if v is not None]
    roots += [pair[1] for pair in machine.input_cache.values()]+machine.outputs+machine.temporaries+machine.iterables+list(extra)
    bytes_=32*len(groups)+sum(5+len(n.encode()) for group in groups for n in group)
    bytes_+=4*(len(machine.temporaries)+len(machine.iterables)+len(machine.input_cache)+len(machine.outputs))
    bytes_+=len(b.wire(machine.executed))+len(b.wire(sorted(machine.conditions)))
    values=set();objects=set()
    while roots:
        value=roots.pop()
        if id(value) in values:continue
        values.add(id(value))
        bytes_+=16+sum(1+len(s.encode()) for s in (*value.deps,*value.operations))
        if value.tag in ('str','int','bool','none'):bytes_+=len(b.wire(value.data));continue
        bytes_+=4
        obj=value.data
        if obj.identifier in objects:continue
        objects.add(obj.identifier)
        items=replacements.get(obj.identifier,obj.items) if replacements else obj.items
        bytes_+=32
        if obj.tag=='list':bytes_+=4*len(items);roots.extend(items)
        elif obj.tag=='dict':bytes_+=6*len(items)+sum(len(k.encode()) for k,_ in items);roots.extend(v for _,v in items)
    return bytes_


def main():
    original=b.Machine.heap;original_collection=b.Machine.collection;checked=0
    def oracle(machine,extra=(),replacements=None):
        nonlocal checked
        actual=original(machine,extra,replacements)
        assert actual==slow(machine,extra,replacements),(actual,slow(machine,extra,replacements))
        checked+=1
        return actual
    def projected_collection(machine,*args,**kwargs):
        nonlocal checked
        value=original_collection(machine,*args,**kwargs)
        projection=kwargs.get('projection')
        if projection is not None:
            expected=slow(machine,[value])
            measured=projection[0]+value.logical_size+4+value.data.base_size
            assert measured==expected,(measured,expected)
            checked+=1
        return value
    sources=[
        'a=[1,2,3]\nb=a\nb[0]=9\nfor x in a:\n    a[1]=x\nprint(a[0])',
        'd={"a":1,"b":2}\ne=d\ne["a"]=4\ne["c"]=5\nprint(d.get("c",0))',
        'def f(a):\n    x=[1,2]\n    x[0]=a\n    return x\na=f(3)\nprint(a[0])',
        'def f():\n    return 1\nprint([0,1][f()])\nprint(1 < f() < 3)',
        's="hello"\nprint(s)\ns="bye"\nprint(s)',
    ]
    with patch.object(b.Machine,'heap',oracle),patch.object(b.Machine,'collection',projected_collection):
        for source in sources:b.run_model('python-07',source)
        for n in range(1,33):b.run_model('python-07','a=['+','.join(str(i) for i in range(n))+']\nb=a\na[0]=3\nprint(b[0])')
    # One actual64-object peak: slow recomputation is intentionally invoked once
    # at that peak, not added to every source operation as benchmark overhead.
    peak_checked=False;peak_snapshot=None;peak_extra=None;peak_bytes=None
    def peak_oracle(machine,extra=(),replacements=None):
        nonlocal peak_checked,peak_snapshot,peak_extra,peak_bytes
        actual=original(machine,extra,replacements)
        if not peak_checked and machine.last_heap_objects==64:
            # This bank never mutates collection contents. Freeze its root and
            # metadata containers at the actual peak, then perform the slow
            # independent analysis after the production-clock fixture finishes.
            # No deadline/fuel guard is replaced, paused or extended.
            peak_snapshot=copy(machine)
            peak_snapshot.globals=machine.globals.copy()
            peak_snapshot.frames=[f.copy() for f in machine.frames]
            peak_snapshot.input_cache=machine.input_cache.copy()
            for name in ('outputs','temporaries','iterables'):
                setattr(peak_snapshot,name,getattr(machine,name).copy())
            peak_snapshot.executed=machine.executed.copy()
            peak_snapshot.conditions=machine.conditions.copy()
            peak_extra=list(extra);peak_bytes=actual;peak_checked=True
        return actual
    with patch.object(b.Machine,'heap',peak_oracle):
        p=b.compile_program('python-07',bank(),general=True);m=b.Machine(p,trace=False).start()
        returned=m.invoke('plan_trip',[m.input([0]*32,f'arg{i}') for i in range(3)]);m.capture(returned)
        assert m.audit_bytes==len(b.wire(m.writes))
    assert peak_checked
    roots=[v for group in [peak_snapshot.globals,*peak_snapshot.frames] for v in group.values() if v is not None]+[p[1] for p in peak_snapshot.input_cache.values()]+peak_snapshot.temporaries+peak_snapshot.iterables+peak_extra
    assert len({v.data.identifier for v in roots if v.tag in ('list','dict','range')})==64
    assert peak_bytes==slow(peak_snapshot,peak_extra)
    checked+=1
    report=dict(status='PASS',independent_heap_comparisons=checked,live64_object_peak_checked=True,
        scope='Uncached byte recomputation validates optimized scalar/collection aggregation, alias roots, mutation projections, output roots and popped-frame returns',clock_guards_enabled=True)
    (ROOT/'docs/final-sprint/evidence/final06b-heap-oracle.json').write_text(json.dumps(report,indent=2)+'\n','utf-8')
    print('PASS independent uncached heap oracle:',checked,'comparisons including64-object peak')


if __name__=='__main__':main()

"""P-A typed data evaluator. Never evaluates learner source as host Python."""
import ast
from dataclasses import dataclass
from contextlib import contextmanager
import json
from time import perf_counter
from .python_syntax import LIMITS, PythonRejected, reject, bound, parse_source

KINDS = {'Module','Assign','AugAssign','Expr','Constant','Name','List','Dict',
 'Subscript','BinOp','UnaryOp','Compare','BoolOp','If','For','FunctionDef',
 'arguments','arg','Return','Call','Attribute','Load','Store','Add','Sub','Mult',
 'FloorDiv','Mod','UAdd','USub','Not','Eq','NotEq','Lt','LtE','Gt','GtE','In',
 'NotIn','And','Or'}
BUILTINS = frozenset(('print','len','range'))


def record(value):
    if isinstance(value, ast.AST):
        return {'type':type(value).__name__, **{key:record(v) for key,v in ast.iter_fields(value)}}
    if type(value) is list:
        return [record(v) for v in value]
    return value


WIRE_ENCODER = json.JSONEncoder(ensure_ascii=False, separators=(',',':'))


def wire(value):
    return WIRE_ENCODER.encode(value).encode('utf-8')


NAME_AUDIT_BASE = len(wire(dict(kind='name',name='',deps=[],operations=[])))


def compile_program(mission, source, *, general=False):
    started=perf_counter()
    # The approved general P-A profile permits4functions. Published mission07
    # narrows this to2; only trusted resource/oracle harnesses select general.
    if mission not in tuple(f'python-0{n}' for n in range(2,8)):
        reject()
    tree, metrics = parse_source(source)
    number=int(mission[-1])
    functions={}
    statements=0
    scopes={id(tree):set()}
    calls={}
    reference_nodes=[]
    def walk(node, owner=None, loops=0, parent=None):
        nonlocal statements
        kind=type(node).__name__
        if isinstance(node,(ast.Name,ast.Call)):
            reference_nodes.append((node,owner,parent))
        if kind not in KINDS:
            reject()
        if (isinstance(node,ast.Expr) and isinstance(node.value,ast.Call)
                and isinstance(node.value.func,ast.Name) and node.value.func.id=='len'
                and len(node.value.args)==1 and isinstance(node.value.args[0],ast.Constant)
                and type(node.value.args[0].value) is str):
            literal=node.value.args[0].value
            node._discarded_len=(len(literal),len(literal.encode('utf-8')),len(wire(literal)))
        if isinstance(node,ast.stmt):
            statements+=1
            bound('statements',statements)
        if isinstance(node,ast.FunctionDef):
            if number!=7 or parent is not tree or node.name in functions or node.name in BUILTINS:
                reject()
            if node.decorator_list or node.returns or node.type_comment or node.type_params:
                reject()
            a=node.args
            if a.posonlyargs or a.kwonlyargs or a.kw_defaults or a.kwarg or a.vararg or a.defaults:
                reject()
            bound('parameters',len(a.args))
            params=[p.arg for p in a.args]
            if set(params)&BUILTINS:reject()
            if len(params)!=len(set(params)) or any(p.annotation or p.type_comment for p in a.args):
                reject('syntax')
            functions[node.name]=node
            bound('functions',len(functions))
            if not general and len(functions)>2:
                reject('complexity')
            scopes[id(tree)].add(node.name)
            scopes[id(node)]=set(params)
            calls[node.name]=set()
            for child in node.body:
                walk(child,node,0,node)
            return
        scope=scopes[id(owner or tree)]
        if isinstance(node,ast.Name):
            if isinstance(node.ctx,ast.Store):
                if node.id in BUILTINS:
                    reject()
                scope.add(node.id)
        elif isinstance(node,ast.Assign):
            if len(node.targets)!=1 or not isinstance(node.targets[0],(ast.Name,ast.Subscript)) or node.type_comment:
                reject()
        elif isinstance(node,ast.AugAssign):
            if not isinstance(node.target,ast.Name) or not isinstance(node.op,ast.Add):
                reject()
        elif isinstance(node,ast.Constant):
            if type(node.value) not in (str,int,bool):
                reject()
        elif isinstance(node,ast.List):
            if number not in (4,5,6,7) or not isinstance(node.ctx,ast.Load):
                reject()
            bound('collection',len(node.elts))
            if any(isinstance(e,(ast.List,ast.Dict)) for e in node.elts):reject()
        elif isinstance(node,ast.Dict):
            if number not in (6,7) or any(k is None for k in node.keys):
                reject()
            bound('collection',len(node.keys))
            keys=[k.value for k in node.keys if isinstance(k,ast.Constant) and type(k.value) is str]
            if len(keys)!=len(set(keys)) or any(isinstance(v,(ast.List,ast.Dict)) for v in node.values):reject()
        elif isinstance(node,ast.If):
            if number not in (3,6,7):
                reject()
        elif isinstance(node,ast.For):
            if number not in (5,7) or not isinstance(node.target,ast.Name) or node.orelse or node.type_comment:
                reject()
            loops+=1
            bound('loop_depth',loops)
        elif isinstance(node,ast.Return):
            if owner is None:
                reject('syntax')
        elif isinstance(node,ast.Attribute):
            if node.attr!='get' or not isinstance(node.value,ast.Name) or not isinstance(parent,ast.Call) or parent.func is not node:
                reject()
        elif isinstance(node,ast.Call):
            if node.keywords:
                reject()
            bound('parameters',len(node.args))
            if not isinstance(node.func,(ast.Name,ast.Attribute)):
                reject()
            if isinstance(node.func,ast.Name) and (node.func.id=='len' and number<4 or node.func.id=='range' and number not in (5,7)):reject()
            if owner and isinstance(node.func,ast.Name) and node.func.id not in BUILTINS:
                calls[owner.name].add(node.func.id)
        elif isinstance(node,ast.Subscript):
            if number not in (4,5,6,7):
                reject()
        for child in node._bounded_children:
            walk(child,owner,loops,node)
    walk(tree)
    for scope in scopes.values():
        bound('bindings',len(scope))
    bound('total_bindings',sum(map(len,scopes.values())))
    def graph(name,path):
        if name in path or name not in functions:
            reject()
        bound('calls',len(path)+1)
        for child in calls[name]:
            graph(child,path+(name,))
    for name in functions:
        graph(name,())
    allowed_scopes={key:scopes[id(tree)]|BUILTINS|local for key,local in scopes.items()}
    for part,owner,parent in reference_nodes:
        if isinstance(part,ast.Name):
            allowed=allowed_scopes[id(owner or tree)]
            if part.id not in allowed:reject()
            if part.id in BUILTINS and not (isinstance(parent,ast.Call) and parent.func is part):reject()
            local=owner is not None and part.id in scopes[id(owner)]
            if part.id in functions and not local and not (isinstance(parent,ast.Call) and parent.func is part):reject()
        if isinstance(part,ast.Call) and isinstance(part.func,ast.Name):
            if owner is not None and part.func.id in scopes[id(owner)]:reject()
            if part.func.id not in BUILTINS|functions.keys():reject()
    encoded=wire(record(tree))
    memory=len(source.encode('utf-8'))+len(encoded)
    bound('memory',memory)
    return dict(tree=tree,metrics=metrics,functions=functions,scopes=scopes,memory=memory,compile_ms=(perf_counter()-started)*1000)


@dataclass(slots=True)
class Value:
    tag: str
    data: object
    deps: frozenset = frozenset()
    operations: frozenset = frozenset()
    encoded_size: int = 0
    logical_size: int = 0
    string_bytes: int = 0
    owner: int = 0

    def __post_init__(self):
        # A name read copies an immutable record with exact cached sizes. Only
        # that internal path supplies logical_size; newly evaluated values are
        # always measured below.
        if self.logical_size:
            return
        if not self.encoded_size and self.tag in ('str','int','bool','none'):
            self.encoded_size=(2 if self.data=='' else len(wire(self.data))) if self.tag=='str' else 4 if self.data is True or self.data is None else 5 if self.data is False else len(str(self.data))
        if self.tag=='str':self.string_bytes=len(self.data.encode('utf-8'))
        self.logical_size=16+self.encoded_size
        for s in self.deps:self.logical_size+=1+len(s)
        for s in self.operations:self.logical_size+=1+len(s)


@dataclass(slots=True)
class Collection:
    identifier: int
    tag: str
    items: object
    base_size: int = 32
    key_bytes: int = 0
    values_by_id: object = None
    value_memory: int = 0
    value_strings: int = 0

    def __post_init__(self):self.refresh()

    def refresh(self):
        self.key_bytes=sum(len(k.encode('utf-8')) for k,_ in self.items) if self.tag=='dict' else 0
        self.base_size=32+(4*len(self.items) if self.tag=='list' else 6*len(self.items)+self.key_bytes if self.tag=='dict' else 0)
        values=self.items if self.tag=='list' else [v for _,v in self.items] if self.tag=='dict' else ()
        self.values_by_id={id(v):v for v in values}
        for value in self.values_by_id.values():
            if value.owner not in (0,self.identifier):raise AssertionError('Scalar record shared across collection allocations')
            value.owner=self.identifier
        self.value_memory=sum(v.logical_size for v in self.values_by_id.values())
        self.value_strings=sum(v.string_bytes for v in self.values_by_id.values())


class Returned(Exception):
    def __init__(self,value):
        self.value=value


class HeldValues(list):
    projection = None


class Machine:
    def __init__(self,program,overrides=None,*,trace=True,attempt_deadline=None):
        self.program=program
        self.overrides=overrides or {}
        self.globals={name:None for name in sorted(program['scopes'][id(program['tree'])])}
        # Binding keys never change within a scope; only their values do.
        self.scope_strings=sum(len(name) for name in self.globals)
        self.scope_memory=32+sum(5+len(name) for name in self.globals)
        self.global_root_counts={}
        self.global_scalar_memory=0
        self.global_scalar_strings=0
        self.global_collections=0
        self.frames=[]
        self.temporaries=[]
        self.iterables=[]
        self.loop_depth=0
        self.input_cache={}
        self.defined={}
        self.stdout=[]
        self.outputs=[]
        self.writes=[]
        self.executed={}
        self.executed_size=2
        self.steps=0
        self.iterations=0
        self.next_object=0
        self.trace=[]
        self.trace_bytes=0
        self.trace_enabled=trace
        self.audit_bytes=2
        self.conditions=set()
        self.conditions_size=2
        self.pure_len_heap=None
        self.started=perf_counter()-program['compile_ms']/1000
        self.attempt_deadline=attempt_deadline
        self.fuel(program['metrics']['nodes'])
        self.heap()

    def fuel(self,amount=1):
        self.steps+=amount
        bound('steps',self.steps)
        elapsed=perf_counter()-self.started
        if elapsed>0.05:
            error=PythonRejected('complexity')
            error.resource='fixture_ms'
            error.value=elapsed*1000
            error.limit=50
            raise error
        if self.attempt_deadline is not None and perf_counter()>self.attempt_deadline:
            error=PythonRejected('complexity');error.resource='attempt_ms';error.limit=500
            raise error

    def scalar(self,value,deps=frozenset(),operations=frozenset()):
        tag='bool' if type(value) is bool else 'int' if type(value) is int else 'str' if type(value) is str else 'none' if value is None else None
        if tag is None:
            reject('runtime')
        if tag=='int':
            bound('integer',abs(value))
        elif tag=='str':
            try:value.encode('utf-8')
            except UnicodeError:reject()
            for char in value:
                p=ord(char)
                if p<32 and char!='\n' or 127<=p<=159 or 0x202a<=p<=0x202e or 0x2066<=p<=0x2069:reject()
            bound('string',len(value))
            bound('string_bytes',len(value.encode('utf-8')))
        return Value(tag,value,deps,operations)

    def collection(self,tag,items,deps=frozenset(),operations=frozenset(),*,projection=None):
        bound('collection',len(items) if tag!='range' else items[3])
        self.next_object+=1
        value=Value(tag,Collection(self.next_object,tag,items),deps,operations)
        if projection is None:
            self.heap([value])
        else:
            # Fresh scalar literal records are still held as temporary roots.
            # The new list aliases those records, adding only its own header,
            # wrapper/reference and slots; all other roots are unchanged.
            memory,strings,objects,slots=projection
            bound('objects',objects+1)
            bound('slots',slots+len(items))
            bound('live_bytes',strings)
            bound('memory',self.program['memory']+memory+value.logical_size+4+value.data.base_size+self.trace_bytes+self.audit_bytes)
        return value

    def heap(self,extra=(),replacements=None):
        if (not extra and not replacements and not self.frames and not self.temporaries
                and not self.input_cache and not self.outputs and not self.global_collections
                and all(v.tag=='range' for v in self.iterables)):
            # Exact scalar-root accounting maintained by committed stores.
            # Ranges contain no Value children; aliases among iterable roots
            # still count their reference slots but only one allocation.
            ranges={id(v):v for v in self.iterables}
            memory=(self.scope_memory+self.global_scalar_memory+4*len(self.iterables)
                    +self.executed_size+self.conditions_size
                    +sum(v.logical_size+4+v.data.base_size for v in ranges.values()))
            strings=self.scope_strings+self.global_scalar_strings
            bound('objects',len({v.data.identifier for v in ranges.values()}))
            bound('slots',3*len({v.data.identifier for v in ranges.values()}))
            bound('live_bytes',strings)
            bound('memory',self.program['memory']+memory+self.trace_bytes+self.audit_bytes)
            self.last_heap_strings=strings
            self.last_heap_objects=len({v.data.identifier for v in ranges.values()})
            self.last_heap_slots=3*self.last_heap_objects
            return memory
        roots=[*(v for v in self.globals.values() if v is not None),*(v for f in self.frames for v in f.values() if v is not None),*(pair[1] for pair in self.input_cache.values()),*self.outputs,*self.temporaries,*self.iterables,*extra]
        visited=set()
        seen_values=set()
        # Packed logical heap wire:16-byte value headers,32-byte collection/scope
        # headers,uint32 references,uint16 dictionary-key lengths,uint8 name lengths.
        strings=self.scope_strings
        slots=0
        memory=self.scope_memory
        memory+=4*(len(self.temporaries)+len(self.iterables)+len(self.input_cache)+len(self.outputs))
        memory+=self.executed_size+self.conditions_size
        # Scalars cannot be shared across distinct collection allocations: every
        # model read produces a new immutable Value record. Loop-target roots can
        # share an element with its owner, which is subtracted exactly below.
        owned_roots={}
        pending=[]
        for value in roots:
            if id(value) in seen_values:continue
            seen_values.add(id(value))
            if value.tag in ('int','str','bool','none'):
                memory+=value.logical_size
                strings+=value.string_bytes
                if value.owner:owned_roots.setdefault(value.owner,[]).append(value)
            else:pending.append(value)
        while pending:
            value=pending.pop()
            memory+=value.logical_size
            if value.tag=='str':
                strings+=value.string_bytes
            elif value.tag not in ('int','bool','none'):
                memory+=4
                obj=value.data
                if obj.identifier in visited:
                    continue
                visited.add(obj.identifier)
                if len(visited)>LIMITS['objects']:
                    bound('objects',len(visited))
                items=replacements.get(obj.identifier,obj.items) if replacements else obj.items
                projected=replacements and obj.identifier in replacements
                key_bytes=sum(len(k.encode('utf-8')) for k,_ in items) if projected and obj.tag=='dict' else obj.key_bytes
                base_size=32+(4*len(items) if obj.tag=='list' else 6*len(items)+key_bytes if obj.tag=='dict' else 0) if projected else obj.base_size
                if obj.tag=='list':
                    slots+=len(items)
                elif obj.tag=='dict':
                    slots+=len(items)*2
                    strings+=key_bytes
                else:
                    slots+=3
                if obj.tag in ('list','dict'):
                    # Collection elements are immutable scalar records. Reuse
                    # exact aggregates, subtracting aliases already counted as
                    # temporary/output/global roots; mutations refresh metadata.
                    if not projected:
                        memory+=obj.value_memory
                        strings+=obj.value_strings
                        for v in owned_roots.get(obj.identifier,()):
                            if id(v) in obj.values_by_id:
                                memory-=v.logical_size
                                strings-=v.string_bytes
                    else:
                        values={id(v):v for v in (items if obj.tag=='list' else (v for _,v in items))}
                        overlaps=[v for v in owned_roots.get(obj.identifier,()) if id(v) in values]
                        # Replacement records remain temporary owner0 roots
                        # until the approved mutation actually commits.
                        overlaps.extend(v for i,v in values.items() if i in seen_values and not v.owner)
                        memory+=sum(v.logical_size for v in values.values())-sum(v.logical_size for v in overlaps)
                        strings+=sum(v.string_bytes for v in values.values())-sum(v.string_bytes for v in overlaps)
                memory+=base_size
        # The walk only measures already-bounded records; no model mutation or
        # output allocation occurs until all aggregate quotas have been checked.
        bound('objects',len(visited))
        bound('slots',slots)
        bound('live_bytes',strings)
        bound('memory',self.program['memory']+memory+self.trace_bytes+self.audit_bytes)
        self.last_heap_strings=strings
        self.last_heap_objects=len(visited)
        self.last_heap_slots=slots
        return memory

    def lookup(self,name):
        if self.frames and name in self.frames[-1]:
            value=self.frames[-1][name]
        else:
            value=self.globals.get(name)
        if value is None:
            reject('runtime')
        return Value(value.tag,value.data,value.deps|{name},value.operations,
                     value.encoded_size,value.logical_size+(0 if name in value.deps else 1+len(name)),value.string_bytes)

    def store(self,name,value):
        self.pure_len_heap=None
        scope=self.frames[-1] if self.frames else self.globals
        if name not in scope or name in BUILTINS or not self.frames and name in self.program['functions']:
            reject()
        old=scope.get(name)
        scope[name]=value
        if not self.frames:self.global_change(old,value)
        try:
            current_heap=self.heap()
        except PythonRejected:
            scope[name]=old
            if not self.frames:self.global_change(value,old)
            raise
        # Names/dependency/operation tags are validated ASCII identifiers. Their
        # exact JSON size follows the same immutable metadata already measured
        # on Value; avoid encoding the identical dependency set on every write.
        tags=len(value.deps)+len(value.operations)
        event_size=(NAME_AUDIT_BASE+len(name)+value.logical_size-16-value.encoded_size
                    +2*tags-bool(value.deps)-bool(value.operations))
        self.audit(dict(kind='name',name=name,deps=sorted(value.deps),operations=sorted(value.operations)),heap_size=current_heap,event_size=event_size)
        if not self.temporaries:
            # The committed store already measured this exact root set. Reuse
            # that structural measurement for a following pure expression;
            # writes, input, frames and nonpure statements invalidate it.
            self.pure_len_heap=(current_heap-self.executed_size-self.conditions_size,self.last_heap_strings)

    def global_change(self,old,new):
        for value,delta in ((old,-1),(new,1)):
            if value is None:continue
            if value.tag not in ('int','str','bool','none'):
                self.global_collections+=delta
                continue
            identifier=id(value)
            count=self.global_root_counts.get(identifier,0)
            updated=count+delta
            if not updated:self.global_root_counts.pop(identifier)
            else:self.global_root_counts[identifier]=updated
            if count==0 or updated==0:
                self.global_scalar_memory+=delta*value.logical_size
                self.global_scalar_strings+=delta*value.string_bytes

    def audit(self,event,replacements=None,*,heap_size=None,event_size=None):
        projected=self.audit_bytes+(len(wire(event)) if event_size is None else event_size)+(1 if self.writes else 0)
        if heap_size is None:heap_size=self.heap(replacements=replacements)
        bound('memory',self.program['memory']+heap_size+self.trace_bytes+projected)
        self.writes.append(event)
        self.audit_bytes=projected

    def plain(self,value):
        self.fuel()
        if value.tag in ('int','bool','str','none'):
            if value.tag=='str':
                self.fuel(len(value.data))
            return value.data
        if value.tag=='list':
            return [self.plain(v) for v in value.data.items]
        if value.tag=='dict':
            result=[]
            for k,v in value.data.items:
                self.fuel(len(k))
                result.append([k,self.plain(v)])
            return {'dict':result}
        return {'range':list(value.data.items[:3])}

    def snapshot(self,returned=None):
        # Project the public wire before constructing lists/dicts/UTF-8 output.
        def sized(v):
            if v.tag in ('str','int','bool','none'):return v.encoded_size
            if v.tag=='range':return len(wire({'range':list(v.data.items[:3])}))
            size=2 if v.tag=='list' else 11
            for i,item in enumerate(v.data.items):
                size+=1 if i else 0
                size+=sized(item) if v.tag=='list' else 3+len(wire(item[0]))+sized(item[1])
                bound('wire',size)
            return size
        def mapping(pairs):
            size=2
            for i,(name,v) in enumerate(pairs):
                size+=(1 if i else 0)+len(wire(name))+1+sized(v)
                bound('wire',size)
            return size
        globals_size=mapping((name,v) for name,v in self.globals.items() if v is not None)
        local_values=[(name,v) for name,v in (self.frames[-1].items() if self.frames else ()) if v is not None and v.tag in ('int','str','bool')]
        locals_size=mapping(local_values)
        stdout_size=2+sum(sized(v) for v in self.outputs)+max(0,len(self.outputs)-1)
        return_size=sized(returned) if returned else 4
        projected=len(wire(dict(stdout=[],values={},locals={},returned=None)))-10+globals_size+locals_size+stdout_size+return_size
        visible=sum(len(('True' if x is True else 'False' if x is False else str(x)).encode('utf-8'))+1 for x in self.stdout)+globals_size+locals_size+(return_size if returned else 0)
        bound('output',visible)
        bound('wire',projected)
        bound('memory',self.program['memory']+self.heap([returned] if returned is not None else ())+projected+self.trace_bytes+self.audit_bytes)
        values={}
        for name,v in self.globals.items():
            if v is None:continue
            self.fuel(len(name))
            values[name]=self.plain(v)
        stdout=[self.plain(v) for v in self.outputs]
        locals_={}
        if self.frames:
            for name,v in self.frames[-1].items():
                if v is not None and v.tag in ('int','str','bool'):
                    self.fuel(len(name))
                    locals_[name]=self.plain(v)
        result=dict(stdout=stdout,values=values,locals=locals_,returned=self.plain(returned) if returned else None)
        if len(wire(result))!=projected:raise AssertionError('Public Python wire accounting mismatch')
        return result

    def capture(self,returned=None):
        result=self.snapshot(returned)
        if self.trace_enabled:
            bound('snapshots',len(self.trace)+1)
            size=len(wire(result))
            bound('trace',self.trace_bytes+size)
            bound('memory',self.program['memory']+self.heap([returned] if returned is not None else ())+self.trace_bytes+size+size+self.audit_bytes)
            self.trace.append(result)
            self.trace_bytes+=size
        return result

    def integer(self,value):
        if value.tag!='int':
            reject('runtime')
        return value.data

    @contextmanager
    def hold(self,nodes):
        base=len(self.temporaries)
        values=HeldValues()
        try:
            constants=all(isinstance(n,ast.Constant) for n in nodes)
            if constants:
                projected=self.heap()
                strings=self.last_heap_strings
                objects,slots=self.last_heap_objects,self.last_heap_slots
            for node in nodes:
                if constants:
                    self.fuel()
                    v=self.scalar(node.value)
                else:
                    v=self.value(node)
                if constants:
                    projected+=4+v.logical_size
                    strings+=v.string_bytes
                    bound('live_bytes',strings)
                    bound('memory',self.program['memory']+projected+self.trace_bytes+self.audit_bytes)
                self.temporaries.append(v)
                values.append(v)
                if not constants:self.heap()
            if constants:values.projection=(projected,strings,objects,slots)
            yield values
        finally:
            del self.temporaries[base:]

    def boolean(self,value):
        if value.tag!='bool':
            reject('runtime')
        return value.data

    def value(self,node):
        self.fuel()
        if isinstance(node,ast.Constant):
            return self.scalar(node.value)
        if isinstance(node,ast.Name):
            return self.lookup(node.id)
        if isinstance(node,ast.List):
            with self.hold(node.elts) as values:
                if len({v.tag for v in values})>1 or any(v.tag not in ('str','int','bool') for v in values):reject()
                return self.collection('list',values,projection=values.projection)
        if isinstance(node,ast.Dict):
            nodes=[item for pair in zip(node.keys,node.values) for item in pair]
            with self.hold(nodes) as items:
                values=[]
                for k,v in zip(items[::2],items[1::2]):
                    if k.tag!='str' or v.tag!='int' or any(k.data==old for old,_ in values):reject()
                    values.append((k.data,v))
                return self.collection('dict',values)
        if isinstance(node,ast.UnaryOp):
            v=self.value(node.operand)
            result=not self.boolean(v) if isinstance(node.op,ast.Not) else self.integer(v)*(-1 if isinstance(node.op,ast.USub) else 1)
            return self.scalar(result,v.deps,v.operations|{type(node.op).__name__})
        if isinstance(node,ast.BinOp):
            with self.hold((node.left,node.right)) as (left,right):
                a,b=self.integer(left),self.integer(right)
                self.fuel()
                op=type(node.op).__name__
                if op in ('FloorDiv','Mod') and b==0:
                    reject('runtime')
                if op=='Add': result=a+b
                elif op=='Sub': result=a-b
                elif op=='Mult':
                    if a and abs(b)>LIMITS['integer']//abs(a): reject('complexity')
                    result=a*b
                elif op=='FloorDiv':result=a//b
                elif op=='Mod':result=a%b
                else:reject()
                return self.scalar(result,left.deps|right.deps,left.operations|right.operations|{op})
        if isinstance(node,ast.BoolOp):
            deps,operations=frozenset(),frozenset()
            for part in node.values:
                value=self.value(part)
                result=self.boolean(value)
                deps|=value.deps
                operations|=value.operations
                if isinstance(node.op,ast.And) and not result or isinstance(node.op,ast.Or) and result:
                    break
            return self.scalar(result,deps,operations|{type(node.op).__name__})
        if isinstance(node,ast.Compare):
            return self.compare(node)
        if isinstance(node,ast.Subscript):
            with self.hold((node.value,node.slice)) as (container,index):
                return self.read(container,index)
        if isinstance(node,ast.Call):
            return self.call(node)
        reject()

    def compare(self,node):
        base=len(self.temporaries)
        try:
            left=self.value(node.left)
            self.temporaries.append(left)
            self.heap()
            deps,operations=left.deps,left.operations
            for op,item in zip(node.ops,node.comparators):
                right=self.value(item)
                self.temporaries.append(right)
                self.heap()
                deps|=right.deps
                operations|=right.operations|{type(op).__name__}
                self.fuel()
                if isinstance(op,(ast.In,ast.NotIn)):
                    self.mark('Membership')
                    if right.tag=='dict' and left.tag=='str':
                        found=False
                        for key,_ in right.data.items:
                            self.fuel(len(key)+len(left.data)+1)
                            if key==left.data:found=True;break
                    elif right.tag=='list' and left.tag in ('str','int','bool'):
                        found=False
                        for v in right.data.items:
                            if v.tag!=left.tag:reject('runtime')
                            self.fuel(1+(len(v.data)+len(left.data) if v.tag==left.tag=='str' else 0))
                            if v.tag==left.tag and v.data==left.data:found=True;break
                    elif right.tag==left.tag=='str':
                        self.fuel(len(left.data)+len(right.data))
                        found=left.data in right.data
                    else:reject('runtime')
                    result=not found if isinstance(op,ast.NotIn) else found
                else:
                    if left.tag!=right.tag or left.tag not in ('str','int','bool'):reject('runtime')
                    if left.tag=='str':self.fuel(len(left.data)+len(right.data))
                    a,b=left.data,right.data
                    if isinstance(op,ast.Eq):result=a==b
                    elif isinstance(op,ast.NotEq):result=a!=b
                    elif isinstance(op,ast.Lt):result=a<b
                    elif isinstance(op,ast.LtE):result=a<=b
                    elif isinstance(op,ast.Gt):result=a>b
                    else:result=a>=b
                if not result:break
                left=right
                self.temporaries[base:]=[left]
            return self.scalar(result,deps,operations)
        finally:
            del self.temporaries[base:]

    def read(self,obj,key,default=None):
        self.fuel()
        if obj.tag=='list' and key.tag=='int':
            n=key.data
            if not -len(obj.data.items)<=n<len(obj.data.items):reject('runtime')
            v=obj.data.items[n]
        elif obj.tag=='dict' and key.tag=='str':
            v=None
            for k,item in obj.data.items:
                self.fuel(1+len(k)+len(key.data))
                if k==key.data:v=item;break
            if v is None:
                if default is None:reject('runtime')
                v=default
        else:reject('runtime')
        return Value(v.tag,v.data,v.deps|obj.deps|key.deps,v.operations|obj.operations|key.operations|{'Subscript'},v.encoded_size)

    def call(self,node):
        # Same explicit temporary roots/checks as hold, without a generator-based
        # context manager on every primitive call. No fuel or quota is skipped.
        base=len(self.temporaries)
        args=[]
        try:
            for argument in node.args:
                value=self.value(argument)
                self.temporaries.append(value)
                args.append(value)
                self.heap()
            return self.call_values(node,args)
        finally:
            del self.temporaries[base:]

    def call_values(self,node,args):
        if isinstance(node.func,ast.Attribute):
            self.mark('Get')
            obj=self.lookup(node.func.value.id)
            if obj.tag!='dict' or len(args)!=2 or args[0].tag!='str' or args[1].tag!='int':reject('runtime')
            return self.read(obj,args[0],args[1])
        name=node.func.id
        if name=='print':
            if len(args)!=1 or args[0].tag not in ('int','bool','str'):reject()
            bound('stdout',len(self.stdout)+1)
            v=args[0]
            projected=self.stdout+[v.data]
            bound('output',sum(len(('True' if x is True else 'False' if x is False else str(x)).encode('utf-8'))+1 for x in projected))
            # Retained print values remain heap roots even after rebinding the name.
            bound('memory',self.program['memory']+self.heap([v])+self.trace_bytes+self.audit_bytes+4)
            self.stdout.append(v.data)
            self.outputs.append(v)
            return self.scalar(None)
        if name=='len':
            if len(args)!=1 or args[0].tag not in ('str','list','dict','range'):reject('runtime')
            v=args[0]
            size=len(v.data) if v.tag=='str' else v.data.items[3] if v.tag=='range' else len(v.data.items)
            return self.scalar(size,v.deps,v.operations|{'len'})
        if name=='range':
            if not 1<=len(args)<=3:reject()
            nums=[self.integer(v) for v in args]
            start,stop,step=(0,nums[0],1) if len(nums)==1 else (nums[0],nums[1],1) if len(nums)==2 else tuple(nums)
            if step==0:reject('runtime')
            length=max(0,(stop-start+step-1)//step) if step>0 else max(0,(start-stop-step-1)//(-step))
            bound('collection',length)
            return self.collection('range',(start,stop,step,length),frozenset().union(*(v.deps for v in args)),frozenset().union(*(v.operations for v in args))|{'range'})
        return self.invoke(name,args)

    def invoke(self,name,args):
        self.pure_len_heap=None
        function=self.defined.get(name)
        if function is None or len(args)!=len(function.args.args):reject('runtime')
        bound('calls',len(self.frames)+1)
        frame={name:None for name in sorted(self.program['scopes'][id(function)])}
        scope_strings=sum(len(name) for name in frame)
        scope_memory=32+sum(5+len(name) for name in frame)
        for param,value in zip(function.args.args,args):frame[param.arg]=value
        self.frames.append(frame)
        self.scope_strings+=scope_strings
        self.scope_memory+=scope_memory
        try:
            self.heap()
            self.block(function.body)
        except Returned as result:
            return result.value
        finally:
            self.frames.pop()
            self.pure_len_heap=None
            self.scope_strings-=scope_strings
            self.scope_memory-=scope_memory
        return self.scalar(None)

    def block(self,statements):
        for statement in statements:self.statement(statement)

    def mark(self,kind):
        old=self.executed.get(kind,0)
        self.executed_size+=len(str(old+1))-len(str(old)) if old else len(kind)+4+(1 if self.executed else 0)
        self.executed[kind]=old+1

    def statement(self,node):
        self.fuel()
        kind=type(node).__name__
        self.mark(kind)

        literal_info=getattr(node,'_discarded_len',None)
        if literal_info is not None:
            # A discarded len(string-literal) cannot mutate bindings/collections.
            # Reuse only the unchanged structural heap between consecutive pure
            # expressions; recheck variable metadata/buffers and temporary bytes.
            self.fuel();self.fuel()  # Call and Constant nodes, unchanged tariff.
            # The immutable literal was fully Unicode/escape checked by the
            # parser gate. A discarded primitive result needs no host Value
            # allocation; its integer guard and exact node fuel still execute.
            scalar_count,string_bytes,encoded_size=literal_info
            bound('string',scalar_count);bound('string_bytes',string_bytes)
            if self.pure_len_heap is None:
                base=self.heap()
                self.pure_len_heap=(base-self.executed_size-self.conditions_size,self.last_heap_strings)
            structural,strings=self.pure_len_heap
            bound('live_bytes',strings+string_bytes)
            bound('memory',self.program['memory']+structural+self.executed_size+self.conditions_size+4+16+encoded_size+self.trace_bytes+self.audit_bytes)
            bound('integer',scalar_count)
            return
        self.pure_len_heap=None
        if isinstance(node,ast.FunctionDef):
            self.defined[node.name]=node
        elif isinstance(node,ast.Assign):
            target=node.targets[0]
            if isinstance(target,ast.Name):
                value=self.input(self.overrides[target.id],target.id) if not self.frames and target.id in self.overrides else self.value(node.value)
                self.store(target.id,value)
            else:
                with self.hold((node.value,target.value,target.slice)) as (value,obj,index):
                    if self.frames and any(v is not None and v.tag in ('list','dict') and v.data is obj.data for v in self.globals.values()):reject()
                    items=obj.data.items.copy() if obj.tag in ('list','dict') else []
                    if obj.tag=='list' and index.tag=='int':
                        n=index.data
                        if not -len(obj.data.items)<=n<len(obj.data.items) or value.tag not in ('str','int','bool') or obj.data.items and value.tag!=obj.data.items[0].tag:reject('runtime')
                        items[n]=value
                        key=n%len(obj.data.items)
                    elif obj.tag=='dict' and index.tag=='str' and value.tag=='int':
                        key=index.data
                        found=next((i for i,(k,_) in enumerate(obj.data.items) if k==key),None)
                        if found is None:
                            bound('collection',len(obj.data.items)+1)
                            items.append((key,value))
                        else:items[found]=(key,value)
                    else:reject('runtime')
                    self.audit(dict(kind='index',identifier=obj.data.identifier,key=key),replacements={obj.data.identifier:items})
                    obj.data.items=items
                    obj.data.refresh()
        elif isinstance(node,ast.AugAssign):
            left,right=self.lookup(node.target.id),self.value(node.value)
            value=self.scalar(self.integer(left)+self.integer(right),left.deps|right.deps,left.operations|right.operations|{'Add'})
            self.store(node.target.id,value)
        elif isinstance(node,ast.Expr):
            if not isinstance(node.value,ast.Call):reject()
            self.value(node.value)
        elif isinstance(node,ast.If):
            condition=self.value(node.test)
            for name in condition.deps-self.conditions:self.conditions_size+=len(name)+2+(1 if self.conditions else 0);self.conditions.add(name)
            self.block(node.body if self.boolean(condition) else node.orelse)
        elif isinstance(node,ast.For):
            bound('loop_depth',self.loop_depth+1)
            self.loop_depth+=1
            try:
                iterable=self.value(node.iter)
                if iterable.tag not in ('list','range'):reject('runtime')
                self.iterables.append(iterable)
                try:
                    count=len(iterable.data.items) if iterable.tag=='list' else iterable.data.items[3]
                    bound('collection',count)
                    for i in range(count):
                        bound('iterations',self.iterations+1)
                        self.iterations+=1
                        self.fuel()
                        value=iterable.data.items[i] if iterable.tag=='list' else self.scalar(iterable.data.items[0]+i*iterable.data.items[2])
                        self.store(node.target.id,value)
                        self.block(node.body)
                        if self.trace_enabled:self.capture()
                finally:self.iterables.pop()
            finally:self.loop_depth-=1
        elif isinstance(node,ast.Return):
            raise Returned(self.value(node.value) if node.value else self.scalar(None))
        else:reject()

    def input(self,value,name):
        self.pure_len_heap=None
        self.fuel()
        deps=frozenset((name,))
        if type(value) in (list,dict) and id(value) in self.input_cache:
            previous=self.input_cache[id(value)][1]
            return Value(previous.tag,previous.data,previous.deps|deps,previous.operations)
        if type(value) is list:
            bound('collection',len(value))
            if len({type(v) for v in value})>1 or any(type(v) not in (str,int,bool) for v in value):reject('runtime')
            self.fuel(len(value)+sum(len(v) for v in value if type(v) is str))
            result=self.collection('list',[self.scalar(v,deps) for v in value],deps)
            self.input_cache[id(value)]=(value,result)
            return result
        if type(value) is dict:
            bound('collection',len(value))
            if any(type(k) is not str or type(v) is not int for k,v in value.items()):reject('runtime')
            self.fuel(len(value)+sum(len(k) for k in value))
            for k in value:self.scalar(k)
            result=self.collection('dict',[(k,self.scalar(v,deps)) for k,v in value.items()],deps)
            self.input_cache[id(value)]=(value,result)
            return result
        if type(value) is str:self.fuel(len(value))
        return self.scalar(value,deps)

    def start(self):
        self.block(self.program['tree'].body)
        return self


def run_model(mission,source,*,overrides=None,arguments=None,trace=True):
    program=compile_program(mission,source)
    machine=Machine(program,overrides,trace=trace).start()
    returned=None
    if arguments is not None:
        returned=machine.invoke('plan_trip',[machine.input(v,f'arg{i}') for i,v in enumerate(arguments)])
    snapshot=machine.capture(returned)
    return dict(snapshot=snapshot,trace=machine.trace,steps=machine.steps,
                iterations=machine.iterations,metrics=program['metrics'])

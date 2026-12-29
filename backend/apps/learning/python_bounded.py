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


def wire(value):
    return json.dumps(value, ensure_ascii=False, separators=(',',':')).encode('utf-8')


def compile_program(mission, source, *, general=False):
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
    def walk(node, owner=None, loops=0, parent=None):
        nonlocal statements
        kind=type(node).__name__
        if kind not in KINDS:
            reject()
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
        for child in ast.iter_child_nodes(node):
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
    def references(part,owner=None,parent=None):
        if isinstance(part,ast.FunctionDef):
            for child in part.body:references(child,part,part)
            return
        if isinstance(part,ast.Name):
            allowed=scopes[id(tree)]|BUILTINS|(scopes[id(owner)] if owner else set())
            if part.id not in allowed:reject()
            if part.id in BUILTINS and not (isinstance(parent,ast.Call) and parent.func is part):reject()
        for child in ast.iter_child_nodes(part):references(child,owner,part)
    references(tree)
    # A function identifier can only be a direct call or a declaration, never data.
    for node in ast.walk(tree):
        if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id not in BUILTINS|functions.keys():reject()
        if isinstance(node,ast.Name) and node.id in functions:
            if not any(isinstance(p,ast.Call) and p.func is node for p in ast.walk(tree)):
                reject()
    encoded=wire(record(tree))
    memory=len(source.encode('utf-8'))+len(encoded)
    bound('memory',memory)
    return dict(tree=tree,metrics=metrics,functions=functions,scopes=scopes,memory=memory)


@dataclass(slots=True)
class Value:
    tag: str
    data: object
    deps: frozenset = frozenset()
    operations: frozenset = frozenset()
    encoded_size: int = 0
    logical_size: int = 0
    string_bytes: int = 0

    def __post_init__(self):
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

    def __post_init__(self):self.refresh()

    def refresh(self):
        self.key_bytes=sum(len(k.encode('utf-8')) for k,_ in self.items) if self.tag=='dict' else 0
        self.base_size=32+(4*len(self.items) if self.tag=='list' else 6*len(self.items)+self.key_bytes if self.tag=='dict' else 0)


class Returned(Exception):
    def __init__(self,value):
        self.value=value


class Machine:
    def __init__(self,program,overrides=None,*,trace=True):
        self.program=program
        self.overrides=overrides or {}
        self.globals={name:None for name in sorted(program['scopes'][id(program['tree'])])}
        # Binding keys never change within a scope; only their values do.
        self.scope_strings=sum(len(name) for name in self.globals)
        self.scope_memory=32+sum(5+len(name) for name in self.globals)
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
        self.started=perf_counter()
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

    def scalar(self,value,deps=frozenset(),operations=frozenset()):
        tag='bool' if type(value) is bool else 'int' if type(value) is int else 'str' if type(value) is str else 'none' if value is None else None
        if tag is None:
            reject('runtime')
        if tag=='int':
            bound('integer',abs(value))
        elif tag=='str':
            try:value.encode('utf-8')
            except UnicodeError:reject()
            bound('string',len(value))
            bound('string_bytes',len(value.encode('utf-8')))
        return Value(tag,value,deps,operations)

    def collection(self,tag,items,deps=frozenset(),operations=frozenset()):
        bound('collection',len(items) if tag!='range' else items[3])
        self.next_object+=1
        value=Value(tag,Collection(self.next_object,tag,items),deps,operations)
        self.heap([value])
        return value

    def heap(self,extra=(),replacements=None):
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
        pending=roots
        while pending:
            value=pending.pop()
            if id(value) in seen_values:continue
            seen_values.add(id(value))
            memory+=value.logical_size
            if value.tag=='str':
                strings+=value.string_bytes
            elif value.tag not in ('int','bool','none'):
                memory+=4
                obj=value.data
                if obj.identifier in visited:
                    continue
                visited.add(obj.identifier)
                bound('objects',len(visited))
                items=replacements.get(obj.identifier,obj.items) if replacements else obj.items
                projected=replacements and obj.identifier in replacements
                key_bytes=sum(len(k.encode('utf-8')) for k,_ in items) if projected and obj.tag=='dict' else obj.key_bytes
                base_size=32+(4*len(items) if obj.tag=='list' else 6*len(items)+key_bytes if obj.tag=='dict' else 0) if projected else obj.base_size
                if obj.tag=='list':
                    slots+=len(items)
                    pending.extend(items)
                elif obj.tag=='dict':
                    slots+=len(items)*2
                    strings+=key_bytes
                    pending.extend(v for _,v in items)
                else:
                    slots+=3
                memory+=base_size
        # The walk only measures already-bounded records; no model mutation or
        # output allocation occurs until all aggregate quotas have been checked.
        bound('slots',slots)
        bound('live_bytes',strings)
        bound('memory',self.program['memory']+memory+self.trace_bytes+self.audit_bytes)
        return memory

    def lookup(self,name):
        if self.frames and name in self.frames[-1]:
            value=self.frames[-1][name]
        else:
            value=self.globals.get(name)
        if value is None:
            reject('runtime')
        return Value(value.tag,value.data,value.deps|{name},value.operations,value.encoded_size)

    def store(self,name,value):
        scope=self.frames[-1] if self.frames else self.globals
        if name not in scope or name in BUILTINS or name in self.program['functions']:
            reject()
        old=scope.get(name)
        scope[name]=value
        try:
            current_heap=self.heap()
        except PythonRejected:
            scope[name]=old
            raise
        self.audit(dict(kind='name',name=name,deps=sorted(value.deps),operations=sorted(value.operations)),heap_size=current_heap)

    def audit(self,event,replacements=None,*,heap_size=None):
        projected=self.audit_bytes+len(wire(event))+(1 if self.writes else 0)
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
        values=[]
        try:
            for node in nodes:
                v=self.value(node)
                self.temporaries.append(v)
                values.append(v)
                self.heap()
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
                return self.collection('list',values)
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
            left,right=self.value(node.left),self.value(node.right)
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
            left=self.value(node.left)
            deps,operations=left.deps,left.operations
            for op,item in zip(node.ops,node.comparators):
                right=self.value(item)
                deps|=right.deps
                operations|=right.operations|{type(op).__name__}
                self.fuel()
                if isinstance(op,(ast.In,ast.NotIn)):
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
            return self.scalar(result,deps,operations)
        if isinstance(node,ast.Subscript):
            container,index=self.value(node.value),self.value(node.slice)
            return self.read(container,index)
        if isinstance(node,ast.Call):
            return self.call(node)
        reject()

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
            self.scope_strings-=scope_strings
            self.scope_memory-=scope_memory
        return self.scalar(None)

    def block(self,statements):
        for statement in statements:self.statement(statement)

    def statement(self,node):
        self.fuel()
        kind=type(node).__name__
        old=self.executed.get(kind,0)
        self.executed_size+=len(str(old+1))-len(str(old)) if old else len(kind)+4+(1 if self.executed else 0)
        self.executed[kind]=old+1
        if isinstance(node,ast.FunctionDef):
            self.defined[node.name]=node
        elif isinstance(node,ast.Assign):
            target=node.targets[0]
            value=self.input(self.overrides[target.id],target.id) if isinstance(target,ast.Name) and not self.frames and target.id in self.overrides else self.value(node.value)
            if isinstance(target,ast.Name):
                self.store(target.id,value)
            else:
                obj,index=self.value(target.value),self.value(target.slice)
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
        deps=frozenset((name,))
        if type(value) in (list,dict) and id(value) in self.input_cache:
            previous=self.input_cache[id(value)][1]
            return Value(previous.tag,previous.data,previous.deps|deps,previous.operations)
        if type(value) is list:
            bound('collection',len(value))
            if len({type(v) for v in value})>1 or any(type(v) not in (str,int,bool) for v in value):reject('runtime')
            result=self.collection('list',[self.scalar(v,deps) for v in value],deps)
            self.input_cache[id(value)]=(value,result)
            return result
        if type(value) is dict:
            bound('collection',len(value))
            if any(type(k) is not str or type(v) is not int for k,v in value.items()):reject('runtime')
            for k in value:self.scalar(k)
            result=self.collection('dict',[(k,self.scalar(v,deps)) for k,v in value.items()],deps)
            self.input_cache[id(value)]=(value,result)
            return result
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

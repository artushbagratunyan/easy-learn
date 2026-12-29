"""Independent server-owned P-A rubrics; no preview result is accepted as proof."""
import ast
from time import perf_counter
from .python_syntax import PythonRejected, reject, bound
from .python_bounded import compile_program, Machine
from .python_content import python_packet

WEATHER=(-20,-1,0,1,12,19,20,21,40)
SUPPLIES=([],[0],[7],[2,3,4],[1,1,1],[-2,5,-3],[1]*32)
QUERIES=('Порт','Музей','Озеро','','порт','__class__')
TRIPS=[([],{},0,0),(['Порт'],{'Порт':4},4,4),(['Порт'],{'Порт':4},3,-1),
 (['Порт','Музей'],{'Порт':4,'Музей':2},6,6),(['Порт','Музей'],{'Порт':4,'Музей':2},5,-1),
 (['Озеро'],{'Порт':4},100,-1),(['Порт','Озеро'],{'Порт':4},100,-1),
 (['Порт','Порт'],{'Порт':4},8,8),(['Музей','Порт'],{'Порт':4,'Музей':2},6,6),
 (['Лагерь'],{'Лагерь':0},0,0),([],{'Порт':4},10,0),(['Лагерь']*32,{'Лагерь':1},32,32)]


def require(test,key):
    if not test:reject(key)


def constant(node,expected):
    if type(expected) is list:
        return isinstance(node,ast.List) and len(node.elts)==len(expected) and all(constant(x,y) for x,y in zip(node.elts,expected))
    if type(expected) is dict:
        return isinstance(node,ast.Dict) and len(node.keys)==len(expected) and all(constant(k,a) and constant(v,b) for k,v,(a,b) in zip(node.keys,node.values,expected.items()))
    return isinstance(node,ast.Constant) and type(node.value) is type(expected) and node.value==expected


def inputs(program,values,key):
    body=program['tree'].body
    require(len(body)>=len(values),key)
    for statement,(name,expected) in zip(body,values.items()):
        require(isinstance(statement,ast.Assign) and isinstance(statement.targets[0],ast.Name) and statement.targets[0].id==name and constant(statement.value,expected),key)
        require(sum(isinstance(n,ast.Name) and isinstance(n.ctx,ast.Store) and n.id==name for n in ast.walk(program['tree']))==1,key)


def grade(mission,program,*,attempt_started=None):
    n=int(mission[-1])
    flat=list(ast.walk(program['tree']))
    fixtures=total=0
    def run(overrides=None,args=None):
        nonlocal fixtures,total
        fixtures+=1
        bound('fixtures',fixtures)
        machine=Machine(program,overrides,trace=False,attempt_deadline=attempt_started+.5 if attempt_started is not None else None).start()
        returned=None
        if args is not None:
            values=[machine.input(v,f'arg{i}') for i,v in enumerate(args)]
            before=[machine.plain(v) for v in values]
            returned=machine.invoke('plan_trip',values)
            require([machine.plain(v) for v in values]==before,'preserve')
        machine.capture(returned)
        total+=machine.steps
        bound('attempt_steps',total)
        return machine,returned
    if n==2:
        inputs(program,{'water':17,'travelers':5},'inputs')
        for water,travelers in ((17,5),(0,5),(5,5),(2,5),(23,4),(-7,3),(7,-3)):
            m,_=run({'water':water,'travelers':travelers})
            share,remaining=m.globals.get('share'),m.globals.get('remaining')
            require(share and share.tag=='int' and {'water','travelers'}<=share.deps and 'FloorDiv' in share.operations,'division')
            require(remaining and remaining.tag=='int' and {'water','travelers'}<=remaining.deps and ('Mod' in remaining.operations or {'Sub','Mult'}<=remaining.operations),'remainder')
            require(m.stdout==[water//travelers,water%travelers] and len(m.outputs)==2 and 'share' in m.outputs[0].deps and 'remaining' in m.outputs[1].deps,'output')
    elif n==3:
        inputs(program,{'temperature':12},'input')
        branches=[x for x in flat if isinstance(x,ast.If)]
        require(len(branches)==2 and branches[0].orelse==[branches[1]] and branches[1].orelse,'branches')
        for temperature in WEATHER:
            m,_=run({'temperature':temperature})
            require('temperature' in m.conditions,'branches')
            expected='Мороз' if temperature<0 else 'Прохладно' if temperature<20 else 'Тепло'
            require(m.stdout==[expected],'boundaries')
    elif n==4:
        inputs(program,{'pack':['Карта','Камень','Фонарь']},'list')
        m,_=run()
        pack=m.globals.get('pack')
        require(pack and pack.tag=='list','list')
        writes=[w for w in m.writes if w['kind']=='index']
        require(writes==[{'kind':'index','identifier':pack.data.identifier,'key':1}],'replace')
        require(m.plain(pack)==['Карта','Компас','Фонарь'],'preserve')
        require(m.stdout==['Компас',3] and len(m.outputs)==2 and 'Subscript' in m.outputs[0].operations and 'len' in m.outputs[1].operations and all('pack' in v.deps for v in m.outputs),'output')
    elif n==5:
        inputs(program,{'supplies':[2,3,4]},'input')
        loops=[x for x in flat if isinstance(x,ast.For)]
        require(len(loops)==1,'loop')
        iterator=loops[0].iter
        allowed=isinstance(iterator,ast.Name) and iterator.id=='supplies'
        allowed=allowed or (isinstance(iterator,ast.Call) and isinstance(iterator.func,ast.Name) and iterator.func.id=='range' and len(iterator.args)==1 and isinstance(iterator.args[0],ast.Call) and isinstance(iterator.args[0].func,ast.Name) and iterator.args[0].func.id=='len' and len(iterator.args[0].args)==1 and isinstance(iterator.args[0].args[0],ast.Name) and iterator.args[0].args[0].id=='supplies')
        require(allowed,'loop')
        top=program['tree'].body
        init=[x for x in top[:top.index(loops[0])] if isinstance(x,ast.Assign) and isinstance(x.targets[0],ast.Name) and x.targets[0].id=='total'] if loops[0] in top else []
        require(len(init)==1 and constant(init[0].value,0),'accumulator')
        for data in SUPPLIES:
            m,_=run({'supplies':data})
            require(m.plain(m.globals['supplies'])==data and not any(w['kind']=='index' for w in m.writes),'input')
            updates=[w for w in m.writes if w['kind']=='name' and w['name']=='total'][1:]
            require(all('Add' in w['operations'] and 'total' in w['deps'] and 'supplies' in w['deps'] for w in updates) and len(updates)==len(data),'accumulator')
            require(m.stdout==[sum(data)] and len(m.outputs)==1 and 'total' in m.outputs[0].deps,'output')
    elif n==6:
        inputs(program,{'routes':{'Порт':4,'Музей':2},'query':'Порт'},'inputs')
        for query in QUERIES:
            m,_=run({'query':query})
            routes=m.globals.get('routes')
            require(routes and routes.tag=='dict','preserve')
            require([w for w in m.writes if w['kind']=='index']==[{'kind':'index','identifier':routes.data.identifier,'key':'Порт'}],'update')
            require(m.plain(routes)=={'dict':[['Порт',6],['Музей',2]]},'preserve')
            require(m.stdout==[{'Порт':6,'Музей':2}.get(query,-1),2] and len(m.outputs)==2 and 'len' in m.outputs[1].operations,'output')
            require('query' in m.outputs[0].deps or 'query' in m.conditions,'lookup')
            require(m.executed.get('Get',0)>0 or m.executed.get('Membership',0)>0,'lookup')
            require('routes' in m.outputs[0].deps or 'routes' in m.conditions,'lookup')
    else:
        function=program['functions'].get('plan_trip')
        require(function and len(function.args.args)==3,'function')
        for stops,costs,budget,expected in TRIPS:
            m,returned=run(args=[stops,costs,budget])
            require(returned and returned.tag=='int' and returned.data==expected and not m.stdout,'cases')
            require(m.executed.get('For',0)>0 and m.executed.get('Return',0)>0,'integration')
            if stops:
                require(m.executed.get('Get',0)>0 or m.executed.get('Membership',0)>0,'integration')
                known=all(stop in costs for stop in stops)
                # Enforce the already-approved integration rubric, rather than
                # accepting a table of answers to the published fixtures.
                if known and expected>=0:
                    require({'arg0','arg1'}<=returned.deps and 'Add' in returned.operations,'integration')
                    require(any(w['kind']=='name' and 'Add' in w['operations'] and {'arg0','arg1',w['name']}<=set(w['deps']) for w in m.writes),'integration')
                    require(m.iterations>=len(stops),'integration')
                require({'arg0','arg1'}<=m.conditions,'integration')
                if known:require('arg2' in m.conditions,'integration')
    return {'fixtures':fixtures,'steps':total}


def check_python_mission(mission,source):
    packet=python_packet(mission)
    started=perf_counter()
    try:
        grade(mission,compile_program(mission,source),attempt_started=started)
        if perf_counter()-started>0.5:reject('complexity')
    except PythonRejected as error:
        key=error.kind if error.kind in packet['feedback_criteria'] else 'runtime'
        return [{'criterion':key,'message':packet['feedback_messages'][key]}]
    except (RecursionError,MemoryError,UnicodeError):
        return [{'criterion':'complexity','message':packet['feedback_messages']['complexity']}]
    return []

"""Server-authoritative J-A rubrics. Preview results are never proofs."""
from time import perf_counter
from .js_bounded import (compile_program, Machine, JsRejected, reject, nodes,
                         identifier, literal, member)
from .js_content import js_packet

PLACES = ['Парк', 'Музей', 'Порт']
EVENTS = ['П', 'Му', 'zzz', '', '<script>', 'п', 'П']
SEARCH = [(['Парк', 'Музей'], 'Парк'), (['Парк', 'Музей'], 'Музей'),
          (['Парк', 'Музей'], 'Озеро'), ([], 'Парк'), (['Парк', 'Парк'], 'Парк'),
          ([''], ''), (['Парк'], 'парк'), (['Озеро', 'Парк', 'Музей'], 'Музей')]


def grade(mission, program):
    number = int(mission[-1])
    tree = program['tree']
    flat = [n for n, _, _ in nodes(tree)]
    declarations = {identifier(n['id']): n for n in flat if n['type'] == 'VariableDeclarator'}
    assignments = [n for n in flat if n['type'] == 'AssignmentExpression']
    logs = [n for n in flat if n['type'] == 'CallExpression' and member(n['callee'], 'log')]
    def require(test, criterion):
        if not test:
            reject(criterion)
    def init(name, expected):
        d = declarations.get(name)
        if not d:
            return False
        if type(expected) is list:
            node = d['init']
            return node['type'] == 'ArrayExpression' and [x['value'] for x in node['elements']] == expected
        return literal(d['init'], expected)
    if number == 2:
        require(init('steps', 4) and tree['body'][0]['type'] == 'VariableDeclaration' and tree['body'][0]['kind'] == 'let', 'initial')
        a = assignments[0] if len(assignments) == 1 else None
        require(a and identifier(a['left']) == 'steps', 'update')
        r = a['right']
        shape = (a['operator'] == '+=' and literal(r, 3) or a['operator'] == '=' and r['type'] == 'BinaryExpression' and r['operator'] == '+' and
                 (identifier(r['left']) == 'steps' and literal(r['right'], 3) or literal(r['left'], 3) and identifier(r['right']) == 'steps'))
        require(shape, 'update')
        m = Machine(program).start()
        require(m.cell('steps').value == 7 and m.stdout == [7] and len(logs) == 1 and len(logs[0]['arguments']) == 1 and identifier(logs[0]['arguments'][0]) == 'steps', 'output')
    elif number == 3:
        require(init('water', 5) and tree['body'][0]['type'] == 'VariableDeclaration' and tree['body'][0]['kind'] == 'const', 'input')
        conditions = [n for n in flat if n['type'] == 'IfStatement']
        require(len(conditions) == 1 and conditions[0].get('alternate') and any(identifier(n) == 'water' for n, _, _ in nodes(conditions[0]['test'])), 'branches')
        for water in (0, 2, 3, 4, 5, 10):
            m = Machine(program, {'water': water}).start()
            require(m.stdout == ['Можно идти' if water >= 3 else 'Нужна вода'], 'boundary')
    elif number == 4:
        require(init('finds', ['Карта', 'Камень', 'Фонарь']), 'array')
        m = Machine(program).start()
        require(m.writes == ['index'] and len(assignments) == 1, 'replace')
        require(m.cell('finds').value == ['Карта', 'Компас', 'Фонарь'], 'preserve')
        require(m.stdout == ['Компас', 3] and len(logs) == 2 and all(len(n['arguments']) == 1 and n['arguments'][0]['type'] == 'MemberExpression' and identifier(n['arguments'][0]['object']) == 'finds' for n in logs), 'output')
    elif number == 5:
        f = program['functions'].get('findPlace')
        require(f and len(f['params']) == 2, 'function')
        for items, query in SEARCH:
            original = items[:]
            m = Machine(program).start()
            actual = m.invoke('findPlace', [items, query])
            require(type(actual) is int and actual == (items.index(query) if query in items else -1) and items == original, 'cases')
    else:
        require(init('places', PLACES), 'fixture' if number == 6 else 'state')
        for key in ('query', 'list', *(('count',) if number == 7 else ())):
            d = declarations.get(key)
            require(d and d['init']['type'] == 'CallExpression' and member(d['init']['callee'], 'querySelector') and len(d['init']['arguments']) == 1 and literal(d['init']['arguments'][0], '#' + key), 'fixture' if number == 6 else 'state')
        calls = [n for n in flat if n['type'] == 'CallExpression']
        registrations = [n for n in calls if member(n['callee'], 'addEventListener')]
        require(len(registrations) == 1 and len(registrations[0]['arguments']) == 2, 'event')
        handler = identifier(registrations[0]['arguments'][1])
        startup = [s for s in tree['body'] if s['type'] == 'ExpressionStatement' and s['expression']['type'] == 'CallExpression' and identifier(s['expression']['callee']) == handler]
        require(len(startup) == 1, 'event')
        require(any(member(n['callee'], 'filter') for n in calls) and any(member(n['callee'], 'includes') for n in calls), 'filter' if number == 6 else 'functions')
        if number == 7:
            require(init('visible', []) and any(n['type'] == 'IfStatement' for n in flat) and any(identifier(a['left']) == 'visible' for a in assignments), 'state')
        for places in (PLACES, ['Озеро', 'Музей', 'Парк'], [], ['Парк'], ['Парк', 'Парк'], ['Порт', 'Музей', 'Парк']):
            m = Machine(program, {'places': places}).start()
            require(len(m.listeners) == 1 and not m.stdout, 'event')
            for idx, q in enumerate(['', *EVENTS]):
                if idx:
                    m.event(q)
                matches = [x for x in places if q in x]
                expected = ', '.join(matches) if matches or number == 6 else 'Ничего не найдено'
                require(m.texts['list'] == expected, 'render' if number == 6 else 'empty')
                if number == 7:
                    require(m.cell('visible').value == matches and m.texts['count'] == str(len(matches)), 'count')
                require(m.cell('places').value == places, 'fixture' if number == 6 else 'state')


def check_js_mission(mission, source):
    packet = js_packet(mission)
    started = perf_counter()
    try:
        program = compile_program(mission, source)
        grade(mission, program)
        if perf_counter() - started > 0.5:
            reject('complexity')
    except JsRejected as error:
        criterion = error.kind if error.kind in packet['feedback_criteria'] else 'unsupported'
        return [{'criterion': criterion, 'message': packet['feedback_messages'][criterion]}]
    except (RecursionError, MemoryError):
        return [{'criterion': 'complexity', 'message': packet['feedback_messages']['complexity']}]
    return []

"""J-A: source is data. Bounded ESTree interpretation, never host code execution.

No runtime, imports, dynamic properties, native callbacks or DOM handles are
available to a program. Parser failures are sanitized, not echoed or logged.
"""
from dataclasses import dataclass
import re
from time import perf_counter

import esprima

LIMITS = dict(source=8192, tokens=1024, nesting=12, comments=1024, digits=6,
              nodes=512, depth=12, bindings=16, functions=4, parameters=2,
              statements=32, array=32, string=128, integer=1000000,
              steps=4096, calls=4, events=16, scenario_steps=65536,
              stdout=16, output=2048, listeners=1)
IDENTIFIER = re.compile(r'^[A-Za-z_$][A-Za-z0-9_$]*$')
BANNED = frozenset(('__proto__', 'prototype', 'constructor', 'window', 'parent',
    'globalThis', 'self', 'eval', 'Function', 'fetch', 'XMLHttpRequest', 'WebSocket',
    'localStorage', 'sessionStorage', 'location', 'navigator', 'this', 'undefined',
    'NaN', 'Infinity', 'arguments'))
MEMBERS = frozenset(('length', 'value', 'textContent', 'log', 'querySelector',
                    'addEventListener', 'indexOf', 'filter', 'join', 'includes'))
OUTSIDE_KEYWORDS = frozenset(('import', 'export', 'await', 'yield', 'class', 'new', 'this',
    'while', 'for', 'do', 'switch', 'try', 'throw', 'async', 'var', 'debugger', 'with',
    'delete', 'typeof', 'void', 'in', 'instanceof', 'extends', 'super', 'break', 'continue'))
SHAPES = {
    'Program': ('body',), 'VariableDeclaration': ('declarations',),
    'VariableDeclarator': ('id', 'init'), 'Identifier': (), 'Literal': (),
    'ArrayExpression': ('elements',), 'ExpressionStatement': ('expression',),
    'AssignmentExpression': ('left', 'right'), 'BinaryExpression': ('left', 'right'),
    'UnaryExpression': ('argument',), 'IfStatement': ('test', 'consequent', 'alternate'),
    'BlockStatement': ('body',), 'FunctionDeclaration': ('id', 'params', 'body'),
    'ReturnStatement': ('argument',), 'CallExpression': ('callee', 'arguments'),
    'MemberExpression': ('object', 'property'),
}


class JsRejected(Exception):
    def __init__(self, kind='unsupported'):
        self.kind = kind


def reject(kind='unsupported'):
    raise JsRejected(kind)


def bound(name, value):
    if value > LIMITS[name]:
        reject('complexity')
    return value


def preflight(source):
    """Linear lexical gate, before the general parser allocates its AST.

    This is not a JS syntax parser. Outside-profile lexemes return unsupported;
    only definite malformed strings/comments/delimiters return syntax.
    """
    if type(source) is not str:
        reject()
    try:
        bound('source', len(source.encode('utf-8')))
    except UnicodeError:
        reject()
    i, tokens, comments, stack, stream = 0, 0, 0, [], []
    while i < len(source):
        c = source[i]
        if c in ' \t\r\n':
            i += 1
            continue
        if source.startswith('//', i) or source.startswith('/*', i):
            start = i
            if source.startswith('//', i):
                while i < len(source) and source[i] not in '\r\n\u2028\u2029':
                    i += 1
            else:
                end = source.find('*/', i + 2)
                if end < 0:
                    reject('syntax')
                i = end + 2
            comments += len(source[start:i].encode('utf-8'))
            bound('comments', comments)
            continue
        tokens += 1
        bound('tokens', tokens)
        if c in '\"\'':
            quote, length = c, 0
            i += 1
            while i < len(source) and source[i] != quote:
                if source[i] in '\r\n':
                    reject('syntax')
                if ord(source[i]) < 32 or ord(source[i]) == 127:
                    reject()
                if source[i] == '\\':
                    i += 1
                    if i >= len(source) or source[i] not in '\\"\'':
                        reject()
                length += 1
                bound('string', length)
                i += 1
            if i == len(source):
                reject('syntax')
            i += 1
            stream.append('@string')
            continue
        if c.isascii() and (c.isalpha() or c in '_$'):
            start = i
            i += 1
            while i < len(source) and source[i].isascii() and (source[i].isalnum() or source[i] in '_$'):
                i += 1
            if source[start:i] in OUTSIDE_KEYWORDS:
                reject()
            stream.append(source[start:i])
            continue
        if c.isascii() and c.isdigit():
            start = i
            while i < len(source) and source[i].isascii() and (source[i].isalnum() or source[i] in '._'):
                i += 1
            raw = source[start:i]
            if not raw.isdecimal() or len(raw) > 1 and raw[0] == '0':
                reject()
            bound('digits', len(raw))
            stream.append('@number')
            continue
        operator = next((op for op in ('===', '!==', '>=', '<=', '+=') if source.startswith(op, i)), None)
        if operator:
            stream.append(operator)
            i += len(operator)
            continue
        if c not in '{}[]();,.=+-<>':
            reject()
        # Unsupported compound operators must not be reinterpreted as a new syntax.
        if source[i:i + 2] in ('++', '--', '=>', '==', '-=', '<<', '>>'):
            reject()
        if c in '{[(':
            stack.append(c)
            bound('nesting', len(stack))
        elif c in '}])':
            if not stack or stack.pop() != {'}': '{', ']': '[', ')': '('}[c]:
                reject('syntax')
        stream.append(c)
        i += 1
    if stack:
        reject('syntax')
    assignments = 0
    for index, token in enumerate(stream):
        if token == ';':
            assignments = 0
        elif token in ('=', '+='):
            assignments += 1
            if assignments > 1:
                reject()  # Nested assignment expressions are outside this profile.
        if token == '-' and stream[max(0, index - 2):index + 1] == ['-', '-', '-']:
            reject()  # Unary '-' only takes a literal; no unbounded unary chain.
        if token == '.' and (index >= 2 and stream[index - 2] == '.' or index and stream[index - 1] in (')', ']')):
            reject()  # Host/member/call-result chains are never supported.
    return dict(tokens=tokens, comments=comments)


def nodes(tree):
    pending = [(tree, 1, None)]
    while pending:
        node, depth, parent = pending.pop()
        if type(node) is not dict or node.get('type') not in SHAPES:
            reject()
        yield node, depth, parent
        for key in reversed(SHAPES[node['type']]):
            child = node.get(key)
            if child is None:
                continue
            for item in reversed(child if type(child) is list else [child]):
                pending.append((item, depth + 1, node))


def identifier(node):
    return node.get('name') if node and node.get('type') == 'Identifier' else None


def member(node, name=None):
    return (node and node.get('type') == 'MemberExpression' and not node.get('computed')
            and (name is None or identifier(node['property']) == name))


def literal(node, expected):
    return node and node.get('type') == 'Literal' and type(node.get('value')) is type(expected) and node['value'] == expected


def compile_program(mission, source):
    if mission not in tuple(f'javascript-0{i}' for i in range(2, 8)):
        reject()
    metrics = preflight(source)
    try:
        tree = esprima.parseScript(source, {'range': True, 'tolerant': False}).toDict()
    except (RecursionError, MemoryError):
        reject('complexity')
    except Exception:
        reject('syntax')
    number = int(mission[-1])
    functions, bindings, statements, all_nodes = {}, 0, 0, []
    for node, depth, parent in nodes(tree):
        all_nodes.append(node)
        bound('nodes', len(all_nodes))
        bound('depth', depth)
        kind = node['type']
        if kind.endswith('Statement') or kind in ('VariableDeclaration', 'FunctionDeclaration'):
            statements += 1
            bound('statements', statements)
        if kind in ('VariableDeclaration', 'ExpressionStatement', 'ReturnStatement'):
            if not source[:node['range'][1]].rstrip().endswith(';'):
                reject()  # Valid ASI is outside the published profile, not bad syntax.
        if kind == 'Identifier':
            if not IDENTIFIER.fullmatch(node['name']) or node['name'] in BANNED:
                reject()
            if node['name'] in ('console', 'document') and not (
                    parent and parent['type'] == 'MemberExpression' and parent['object'] is node):
                reject()
        elif kind == 'Literal':
            v = node.get('value')
            if type(v) not in (str, int, bool) or 'regex' in node:
                reject()
            if type(v) is str:
                bound('string', len(v))
            elif type(v) is int:
                bound('integer', abs(v))
        elif kind == 'VariableDeclaration':
            if node['kind'] not in ('let', 'const') or len(node['declarations']) != 1:
                reject()
        elif kind == 'VariableDeclarator':
            if not identifier(node['id']) or node.get('init') is None:
                reject()
            bindings += 1
            bound('bindings', bindings)
        elif kind == 'ArrayExpression':
            if number < 4:
                reject()
            bound('array', len(node['elements']))
            if any(not x or x['type'] != 'Literal' or type(x.get('value')) is not str for x in node['elements']):
                reject()
        elif kind == 'FunctionDeclaration':
            if number < 5 or parent is not tree or node.get('async') or node.get('generator'):
                reject()
            name = identifier(node['id'])
            if not name or name in functions or name in ('console', 'document', 'places', 'query', 'list', 'count', 'visible'):
                reject()
            params = [identifier(p) for p in node['params']]
            bound('parameters', len(params))
            if None in params or len(set(params)) != len(params):
                reject()
            functions[name] = node
            bound('functions', len(functions))
            if number == 5 and len(functions) > 2:
                reject()
            bindings += 1 + len(params)
            bound('bindings', bindings)
        elif kind == 'IfStatement':
            if number in (2, 4) or node['consequent']['type'] != 'BlockStatement' or (node.get('alternate') and node['alternate']['type'] != 'BlockStatement'):
                reject()
        elif kind == 'AssignmentExpression':
            if number in (3, 5) or node['operator'] not in ('=', '+=') or parent['type'] != 'ExpressionStatement':
                reject()
            if number >= 6 and not (identifier(node['left']) == 'visible' and number == 7 or member(node['left'], 'textContent')):
                reject()
        elif kind == 'BinaryExpression':
            if node['operator'] not in ('+', '-', '===', '!==', '<', '<=', '>', '>='):
                reject()
        elif kind == 'UnaryExpression':
            if node['operator'] != '-' or node['argument']['type'] != 'Literal' or type(node['argument'].get('value')) is not int:
                reject()
        elif kind == 'MemberExpression':
            if node.get('optional'):
                reject()
            if node['computed']:
                if number < 4:
                    reject()
            elif identifier(node['property']) not in MEMBERS:
                reject()
            # No intermediate host/method values or chained member access.
            if node['object']['type'] != 'Identifier':
                reject()
        elif kind == 'CallExpression':
            if node.get('optional') or len(node['arguments']) > 2:
                reject()
            callee = node['callee']
            if not identifier(callee) and not member(callee):
                reject()
            if member(callee):
                prop, obj = identifier(callee['property']), identifier(callee['object'])
                allowed = {'log'} | ({'indexOf'} if number >= 5 else set()) | ({'filter', 'includes', 'join', 'querySelector', 'addEventListener'} if number >= 6 else set())
                if prop not in allowed or prop == 'log' and obj != 'console' or prop == 'querySelector' and obj != 'document':
                    reject()
    # All names are lexical data. Forbid ambiguous shadowing, even in dead code.
    declared = set(functions)
    for node in all_nodes:
        if node['type'] == 'VariableDeclarator':
            name = identifier(node['id'])
            if name in declared or name in ('console', 'document'):
                reject()
            declared.add(name)
    for f in functions.values():
        if any(identifier(p) in declared or identifier(p) in ('console', 'document') for p in f['params']):
            reject()
    # Resolve every reference, including dead branches, before evaluating anything.
    all_params = {identifier(p) for f in functions.values() for p in f['params']}
    for node, _, parent in nodes(tree):
        if node['type'] == 'Identifier':
            is_property = parent and member(parent) and parent['property'] is node
            if not is_property and node['name'] not in declared | all_params | {'console', 'document'}:
                reject()
            if node['name'] in functions and not (
                    parent and (parent['type'] == 'FunctionDeclaration' and parent['id'] is node
                    or parent['type'] == 'CallExpression' and (parent['callee'] is node
                    or member(parent['callee'], 'filter') or member(parent['callee'], 'addEventListener')))):
                reject()
        if node['type'] == 'MemberExpression' and not node['computed']:
            prop = identifier(node['property'])
            if prop in MEMBERS - {'length', 'value', 'textContent'} and not (parent and parent['type'] == 'CallExpression' and parent['callee'] is node):
                reject()
            if prop == 'textContent' and not (parent and parent['type'] == 'AssignmentExpression' and parent['left'] is node):
                reject()
    global_names = set(functions) | {identifier(s['declarations'][0]['id']) for s in tree['body'] if s['type'] == 'VariableDeclaration'} | {'console', 'document'}
    def resolve(part, allowed, parent=None):
        if part['type'] == 'FunctionDeclaration':
            resolve(part['body'], global_names | {identifier(p) for p in part['params']}, part)
            return
        if part['type'] in ('Program', 'BlockStatement'):
            allowed = allowed | {identifier(s['declarations'][0]['id']) for s in part['body'] if s['type'] == 'VariableDeclaration'}
        if part['type'] == 'Identifier' and not (parent and member(parent) and parent['property'] is part):
            if part['name'] not in allowed:
                reject()
        for key in SHAPES[part['type']]:
            child = part.get(key)
            for item in child if type(child) is list else [child] if child else []:
                resolve(item, allowed, part)
    resolve(tree, global_names)
    graph = {name: set() for name in functions}
    def calls(part, owner=None):
        for node, _, _ in nodes(part):
            if node['type'] != 'CallExpression':
                continue
            callee, args = node['callee'], node['arguments']
            target = identifier(callee)
            if member(callee, 'filter'):
                target = identifier(args[0]) if len(args) == 1 else None
                if target not in functions or len(functions[target]['params']) != 1:
                    reject()
            if member(callee, 'addEventListener'):
                if owner is not None or len(args) != 2 or not literal(args[0], 'input'):
                    reject()
                target = identifier(args[1])
                if target not in functions or functions[target]['params']:
                    reject()
            if target:
                if target not in functions:
                    reject()
                if owner:
                    graph[owner].add(target)
    for name, f in functions.items():
        calls(f['body'], name)
    for stmt in tree['body']:
        if stmt['type'] != 'FunctionDeclaration':
            calls(stmt)
    def visit(name, path):
        if name in path:
            reject()
        bound('calls', len(path) + 1)
        for child in graph[name]:
            visit(child, path + (name,))
    for name in functions:
        visit(name, ())
    metrics.update(nodes=len(all_nodes), statements=statements, bindings=bindings, functions=len(functions))
    return dict(tree=tree, functions=functions, metrics=metrics)


@dataclass(frozen=True)
class Control:
    name: str


@dataclass
class Cell:
    value: object = None
    initialized: bool = False
    mutable: bool = False


class Returned(Exception):
    def __init__(self, value):
        self.value = value


class Machine:
    def __init__(self, program, overrides=None, query=''):
        self.started = perf_counter()
        self.program, self.overrides = program, overrides or {}
        self.globals, self.scopes = {}, []
        self.stdout, self.writes, self.listeners = [], [], []
        self.query, self.texts = query, {'list': '', 'count': ''}
        self.steps, self.total, self.call_depth = 0, 0, 0
        self.fuel(program['metrics']['nodes'])
        self.string(query)

    def fuel(self, amount=1):
        if perf_counter() - self.started > 0.05:
            reject('complexity')
        self.steps += amount
        self.total += amount
        bound('steps', self.steps)
        bound('scenario_steps', self.total)

    def string(self, value):
        if type(value) is not str:
            reject()
        try:
            value.encode('utf-8')
        except UnicodeError:
            reject()
        bound('string', len(value))
        return value

    def integer(self, value):
        if type(value) is not int:
            reject()
        bound('integer', abs(value))
        return value

    def cell(self, name):
        for scope in reversed(self.scopes):
            if name in scope:
                if not scope[name].initialized:
                    reject()
                return scope[name]
        if name in self.globals and self.globals[name].initialized:
            return self.globals[name]
        reject()

    def value(self, node):
        self.fuel()
        kind = node['type']
        if kind == 'Literal':
            return node['value']
        if kind == 'Identifier':
            return self.cell(node['name']).value
        if kind == 'ArrayExpression':
            return [self.value(x) for x in node['elements']]
        if kind == 'UnaryExpression':
            return self.integer(-self.integer(self.value(node['argument'])))
        if kind == 'BinaryExpression':
            left, right, op = self.value(node['left']), self.value(node['right']), node['operator']
            if op in ('+', '-'):
                a, b = self.integer(left), self.integer(right)
                return self.integer(a + b if op == '+' else a - b)
            if type(left) is not type(right) or type(left) not in (str, int, bool):
                reject()
            if type(left) is str:
                # JS compares UTF-16 code units, not Unicode code points.
                self.fuel(len(left) + len(right))
                left, right = left.encode('utf-16-be'), right.encode('utf-16-be')
            if op == '===':
                return left == right
            if op == '!==':
                return left != right
            return {'<': lambda: left < right, '<=': lambda: left <= right,
                    '>': lambda: left > right, '>=': lambda: left >= right}[op]()
        if kind == 'MemberExpression':
            obj = self.value(node['object'])
            if node['computed']:
                index = self.integer(self.value(node['property']))
                if type(obj) is not list or not 0 <= index < len(obj):
                    reject()
                return obj[index]
            prop = identifier(node['property'])
            if prop == 'length' and type(obj) is list:
                return len(obj)
            if prop == 'value' and obj == Control('query'):
                return self.query
            reject()
        if kind == 'CallExpression':
            return self.call(node)
        if kind == 'AssignmentExpression':
            right, left = self.value(node['right']), node['left']
            name = identifier(left)
            if name:
                cell = self.cell(name)
                if not cell.mutable:
                    reject()
                cell.value = self.integer(self.integer(cell.value) + self.integer(right)) if node['operator'] == '+=' else right
                self.writes.append(name)
                self.output_bound()
            else:
                obj = self.value(left['object'])
                if node['operator'] != '=':
                    reject()
                if left['computed']:
                    idx = self.integer(self.value(left['property']))
                    if type(obj) is not list or not 0 <= idx < len(obj):
                        reject()
                    obj[idx] = self.string(right)
                    self.writes.append('index')
                elif identifier(left['property']) == 'textContent' and isinstance(obj, Control) and obj.name in ('list', 'count'):
                    if type(right) not in (str, int, bool):
                        reject()
                    self.texts[obj.name] = scalar_text(right)
                    self.output_bound()
                else:
                    reject()
            return right
        reject()

    def call(self, node):
        callee, args = node['callee'], node['arguments']
        target = identifier(callee)
        if target:
            return self.invoke(target, [self.value(x) for x in args])
        prop, obj_name = identifier(callee['property']), identifier(callee['object'])
        if prop == 'log' and obj_name == 'console':
            if len(args) != 1:
                reject()
            v = self.value(args[0])
            if type(v) not in (str, int, bool):
                reject()
            bound('stdout', len(self.stdout) + 1)
            self.stdout.append(v)
            self.output_bound()
            return None
        if prop == 'querySelector' and obj_name == 'document':
            if len(args) != 1:
                reject()
            selector = self.value(args[0])
            if selector not in ('#query', '#list', '#count'):
                reject()
            return Control(selector[1:])
        obj = self.value(callee['object'])
        if prop == 'addEventListener':
            if obj != Control('query') or len(args) != 2 or self.value(args[0]) != 'input':
                reject()
            handler = identifier(args[1])
            if handler not in self.program['functions']:
                reject()
            bound('listeners', len(self.listeners) + 1)
            self.listeners.append(handler)
            return None
        if len(args) != 1:
            reject()
        if prop == 'filter':
            if type(obj) is not list:
                reject()
            result, callback = [], identifier(args[0])
            for item in obj:
                self.fuel()
                keep = self.invoke(callback, [item])
                if type(keep) is not bool:
                    reject()
                if keep:
                    result.append(item)
            return result
        arg = self.value(args[0])
        if prop == 'indexOf' and type(obj) is list:
            self.string(arg)
            for i, item in enumerate(obj):
                self.fuel(1 + len(item) + len(arg))
                if item == arg:
                    return i
            return -1
        if prop == 'includes' and type(obj) is str:
            self.string(arg)
            self.fuel(len(obj) + len(arg))
            return arg in obj
        if prop == 'join' and type(obj) is list and arg == ', ':
            size = sum(len(s.encode('utf-8')) for s in obj) + max(0, len(obj) - 1) * 2
            bound('output', size)  # Before allocation, not after a huge join.
            bound('string', sum(len(s) for s in obj) + max(0, len(obj) - 1) * 2)
            self.fuel(sum(len(s) for s in obj) + len(obj))
            return ', '.join(obj)
        reject()

    def output_bound(self):
        size = sum(len(scalar_text(v).encode('utf-8')) for v in self.stdout) + sum(len(v.encode('utf-8')) for v in self.texts.values())
        for cell in self.globals.values():
            if cell.initialized and type(cell.value) in (str, int, bool):
                size += len(scalar_text(cell.value).encode('utf-8'))
            elif cell.initialized and type(cell.value) is list:
                size += sum(len(v.encode('utf-8')) for v in cell.value)
        size += sum(len(name.encode('utf-8')) for name, cell in self.globals.items()
                    if cell.initialized and type(cell.value) in (str, int, bool, list))
        bound('output', size)

    def invoke(self, name, values):
        f = self.program['functions'].get(name)
        if f is None or len(values) != len(f['params']):
            reject()
        self.call_depth += 1
        bound('calls', self.call_depth)
        # A function sees the global lexical environment and its own frame,
        # never the caller's locals (no dynamic scoping).
        old_scopes = self.scopes
        self.scopes = [{identifier(p): Cell(v, True, True) for p, v in zip(f['params'], values)}]
        try:
            self.block(f['body']['body'])
        except Returned as result:
            return result.value
        finally:
            self.call_depth -= 1
            self.scopes = old_scopes
        return None

    def block(self, statements, top=False):
        scope = self.globals if top else {}
        for stmt in statements:
            if stmt['type'] == 'VariableDeclaration':
                d = stmt['declarations'][0]
                name = identifier(d['id'])
                if name in scope:
                    reject()
                scope[name] = Cell(mutable=stmt['kind'] == 'let')
        if not top:
            self.scopes.append(scope)
        try:
            for stmt in statements:
                self.statement(stmt, top)
        finally:
            if not top:
                self.scopes.pop()

    def statement(self, node, top=False):
        self.fuel()
        kind = node['type']
        if kind == 'FunctionDeclaration':
            return
        if kind == 'VariableDeclaration':
            d = node['declarations'][0]
            name = identifier(d['id'])
            v = self.value(d['init'])
            if top and name in self.overrides:
                v = self.overrides[name]
                if type(v) is list:
                    bound('array', len(v))
                    v = [self.string(x) for x in v]
                elif type(v) is int:
                    self.integer(v)
                else:
                    reject()
            cell = self.globals[name] if top else self.scopes[-1][name]
            cell.value, cell.initialized = v, True
            self.output_bound()
        elif kind == 'ExpressionStatement':
            self.value(node['expression'])
        elif kind == 'IfStatement':
            condition = self.value(node['test'])
            if type(condition) is not bool:
                reject()
            branch = node['consequent'] if condition else node.get('alternate')
            if branch:
                self.block(branch['body'])
        elif kind == 'BlockStatement':
            self.block(node['body'])
        elif kind == 'ReturnStatement':
            if not self.call_depth:
                reject()
            raise Returned(self.value(node['argument']) if node.get('argument') else None)
        else:
            reject()

    def start(self):
        self.block(self.program['tree']['body'], top=True)
        return self

    def event(self, query):
        self.query = self.string(query)
        self.steps = 0
        for listener in self.listeners:
            self.invoke(listener, [])
        self.output_bound()

    def snapshot(self):
        # Explicit serialization: no parser nodes, host values or source.
        self.output_bound()
        values = {}
        for name, cell in self.globals.items():
            if cell.initialized and type(cell.value) in (str, int, bool, list):
                values[name] = cell.value[:] if type(cell.value) is list else cell.value
        return dict(stdout=self.stdout[:], values=values, list=self.texts['list'],
                    count=self.texts['count'], listeners=len(self.listeners))


def scalar_text(value):
    return 'true' if value is True else 'false' if value is False else str(value)


def run_model(mission, source, *, query='', events=(), overrides=None, program=None):
    bound('events', len(events))
    program = program or compile_program(mission, source)
    machine = Machine(program, overrides, query).start()
    trace = [machine.snapshot()]
    for text in events:
        machine.event(text)
        trace.append(machine.snapshot())
    return dict(trace=trace, steps=machine.total, metrics=program['metrics'])

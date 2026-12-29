"""P-A lexical/AST parsing boundary. Source is data, never executable code."""
import ast
import io
import re
import token
import tokenize

LIMITS = dict(source=8192, scalars=8192, lines=128, line=512, tokens=1024,
              comments=1024, nesting=12, indent=8, operators=32, unary=8,
              elif_chain=8, logical=64, identifier=32, nodes=512, depth=16,
              statements=64, bindings=16, total_bindings=64, functions=4,
              parameters=3, calls=4, integer=1000000, digits=7, string=128,
              string_bytes=512, collection=32, objects=64, slots=2048,
              live_bytes=65536, loop_depth=2, iterations=1024, steps=8192,
              fixtures=16, attempt_steps=131072, stdout=16, output=4096,
              wire=8192, snapshots=64, trace=65536, memory=262144)


class PythonRejected(Exception):
    def __init__(self, kind='unsupported'):
        self.kind = kind


def reject(kind='unsupported'):
    raise PythonRejected(kind)


def bound(name, value):
    if value > LIMITS[name]:
        error=PythonRejected('complexity')
        error.resource=name
        error.value=value
        error.limit=LIMITS[name]
        raise error
    return value


IDENTIFIER = re.compile(r'[A-Za-z_][A-Za-z0-9_]*\Z')
INTEGER = re.compile(r'(?:0|[1-9][0-9]*)\Z')
OUTSIDE = frozenset(('import', 'from', 'as', 'while', 'async', 'await', 'yield',
    'class', 'try', 'except', 'finally', 'raise', 'assert', 'global', 'nonlocal',
    'with', 'del', 'lambda', 'match', 'case', 'pass', 'break', 'continue', 'None'))
OPS = frozenset(('=', '+=', '+', '-', '*', '//', '%', '==', '!=', '<', '<=',
                 '>', '>=', '(', ')', '[', ']', '{', '}', ':', ',', '.'))
ARITHMETIC = frozenset(('=', '+=', '+', '-', '*', '//', '%', '==', '!=', '<',
                       '<=', '>', '>=', 'and', 'or', 'not', 'in'))


def safe_text(text):
    for char in text:
        point = ord(char)
        if (0xd800 <= point <= 0xdfff or point < 32 and char not in '\r\n\t'
                or 127 <= point <= 159 or 0x202a <= point <= 0x202e or 0x2066 <= point <= 0x2069):
            reject()


def string_literal(raw):
    if len(raw) < 2 or raw[0] not in '\"\'' or raw[:3] in ('"""', "'''"):
        reject()
    quote = raw[0]
    if raw[-1] != quote:
        reject('syntax')
    chars, index, utf8_bytes = [], 1, 0
    while index < len(raw) - 1:
        char = raw[index]
        if char == '\\':
            index += 1
            char = raw[index]
            if char not in '\\"\'n':
                reject()
            if char == 'n':
                char = '\n'
        elif char in '\r\n':
            reject('syntax')
        bound('string', len(chars)+1)
        utf8_bytes+=len(char.encode('utf-8'))
        bound('string_bytes',utf8_bytes)
        chars.append(char)
        index += 1
    result = ''.join(chars)
    bound('string_bytes', len(result.encode('utf-8')))
    return result


def preflight(source):
    if type(source) is not str:
        reject()
    bound('scalars', len(source))
    safe_text(source)
    bound('source', len(source.encode('utf-8')))
    lines = source.replace('\r\n','\n').split('\n')
    if lines and lines[-1]=='':lines.pop()
    bound('lines', len(lines))
    for line in lines:
        bound('line', len(line))
        if '\t' in line:
            reject()
    count = comments = logical = operators = unary = 0
    delimiters, indents, stream, elifs = [], [0], [], {}
    previous = None
    previous_kind = None
    offsets=[0]+[i+1 for i,char in enumerate(source) if char=='\n']
    def location(position):
        row, column = position
        return min(len(source), offsets[row - 1] + column) if row <= len(offsets) else len(source)
    previous_end = 0
    try:
        for part in tokenize.generate_tokens(io.StringIO(source).readline):
            start, end = location(part.start), location(part.end)
            if '\\' in source[previous_end:start]:
                reject()  # Explicit line continuation is outside P-A.
            previous_end = end
            kind, raw = part.type, part.string
            if kind in (tokenize.ENCODING, tokenize.ENDMARKER, tokenize.NL):
                continue
            if kind == tokenize.COMMENT:
                comments += len(raw.encode('utf-8'))
                bound('comments', comments)
                continue
            count += 1
            bound('tokens', count)
            if kind == tokenize.INDENT:
                width = len(raw)
                if width != indents[-1] + 4:
                    reject()
                indents.append(width)
                bound('indent', len(indents) - 1)
            elif kind == tokenize.DEDENT:
                indents.pop()
            elif kind == tokenize.NEWLINE:
                logical += 1
                bound('logical', logical)
                operators = unary = 0
                previous = None
                previous_kind = None
            elif kind == tokenize.STRING:
                if previous_kind == tokenize.STRING:reject()
                string_literal(raw)
            elif kind == tokenize.NUMBER:
                if not INTEGER.fullmatch(raw):
                    reject()
                bound('digits', len(raw))
                bound('integer', int(raw))
            elif kind == tokenize.NAME:
                if not IDENTIFIER.fullmatch(raw) or raw.startswith('__') or raw.endswith('__') or raw in OUTSIDE:
                    reject()
                bound('identifier', len(raw))
                level = indents[-1]
                if raw == 'elif':
                    elifs[level] = elifs.get(level, 0) + 1
                    bound('elif_chain', elifs[level])
                elif raw == 'if':
                    elifs[level] = 0
            elif kind == tokenize.OP:
                if raw not in OPS:
                    reject()
                if raw in '([{':
                    delimiters.append(raw)
                    bound('nesting', len(delimiters))
                elif raw in ')]}':
                    if not delimiters or delimiters.pop() != {')':'(', ']':'[', '}':'{'}[raw]:
                        reject('syntax')
            else:
                reject('syntax' if raw in '\"\'' else 'unsupported')
            if raw in ARITHMETIC or raw in ('(', '[') and previous and (
                    IDENTIFIER.fullmatch(previous) or previous in (')', ']')):
                operators += 1
                bound('operators', operators)
            unary = unary + 1 if raw in ('+', '-', 'not') else 0
            bound('unary', unary)
            if kind not in (tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT):
                previous = raw
                previous_kind = kind
            stream.append((token.tok_name[kind], raw))
    except (tokenize.TokenError, IndentationError, SyntaxError):
        reject('syntax')
    if delimiters:
        reject('syntax')
    return dict(tokens=count, comments=comments, logical=logical)


def parse_source(source):
    metrics = preflight(source)
    try:
        tree = ast.parse(source, mode='exec')
    except (SyntaxError, ValueError):
        reject('syntax')
    except (RecursionError, MemoryError):
        reject('complexity')
    pending, nodes, depth = [(tree, 1)], 0, 0
    while pending:
        node, level = pending.pop()
        nodes += 1
        depth = max(depth, level)
        bound('nodes', nodes)
        bound('depth', level)
        children=tuple(ast.iter_child_nodes(node))
        node._bounded_children=children
        pending.extend((child, level + 1) for child in children)
    metrics.update(nodes=nodes, depth=depth)
    return tree, metrics

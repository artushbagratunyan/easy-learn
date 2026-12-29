"""Bounded tinycss2 AST -> finite IR. No CSS execution, network or regex stylesheet parser."""
import re

import tinycss2

from .css_content import CSS_IDS, css_packet


class CssRejected(Exception):
    def __init__(self, criterion='syntax'):
        self.criterion = criterion


def reject(criterion='syntax'):
    raise CssRejected(criterion)


def preflight(code):
    if not isinstance(code, str):
        reject()
    try:
        size = len(code.encode('utf-8'))
    except UnicodeError:
        reject()
    if size > 32768:
        reject('complexity')
    if any(c in '\\<' or ord(c) == 127 or (ord(c) < 32 and c not in '\t\n\r\f') for c in code):
        reject()
    position, comments, tokens, stack = 0, 0, 0, []
    while position < len(code):
        c = code[position]
        if code.startswith('-->', position):
            reject()
        if code.startswith('/*', position):
            end = code.find('*/', position + 2)
            if end < 0:
                reject()
            comments += len(code[position:end + 2].encode('utf-8'))
            if comments > 2048:
                reject('complexity')
            position = end + 2
            continue
        if c in ' \t\r\n\f':
            position += 1
            continue
        if ord(c) > 126 or c in '\"\'':
            reject()
        tokens += 1
        if tokens > 2048:
            reject('complexity')
        if c in '{([':
            stack.append(c)
            if len(stack) > 4:
                reject('complexity')
        elif c in '})]':
            if not stack or stack.pop() != {'}': '{', ')': '(', ']': '['}[c]:
                reject()
        if c in '+-' and position + 1 < len(code) and (code[position + 1].isdigit() or code[position + 1] == '.'):
            reject()
        if c.isascii() and (c.isdigit() or (c == '.' and position + 1 < len(code) and code[position + 1].isdigit())):
            start = position
            while position < len(code) and code[position] in '0123456789.':
                position += 1
            if position - start > 8:
                reject('complexity')
            if position < len(code) and code[position] in 'eE':
                reject()
        elif c.isascii() and (c.isalnum() or c in '_-'):
            position += 1
            while position < len(code) and code[position].isascii() and (code[position].isalnum() or code[position] in '_-'):
                position += 1
        else:
            position += 1
    if stack:
        reject()


def significant(tokens):
    return [t for t in tokens if t.type not in ('whitespace', 'comment')]


def number(representation):
    # Primitive numeric-token grammar only; AST supplies token boundaries.
    if len(representation) > 8 or not re.fullmatch(r'(?:[0-9]+(?:\.[0-9]{1,2})?|\.[0-9]{1,2})', representation):
        reject()
    whole, _, fraction = representation.partition('.')
    whole = whole.lstrip('0') or '0'
    fraction = fraction.rstrip('0')
    return whole + ('.' + fraction if fraction else '')


def numeric(token, unit=None):
    if unit is None:
        if token.type != 'number':
            reject()
    elif token.type != 'dimension' or token.lower_unit != unit:
        reject()
    return number(token.representation)


def px(token):
    if token.type == 'number':
        if numeric(token) != '0':
            reject()
        return '0'
    value = numeric(token, 'px')
    return '0' if value == '0' else value + 'px'


def value(tokens, grammar):
    t = significant(tokens)
    if grammar.startswith('px_number') and len(t) == 1:
        return px(t[0])
    if grammar.startswith('unitless_') and len(t) == 1:
        n = numeric(t[0])
        if grammar == 'unitless_integer' and '.' in n:
            reject()
        return n
    if grammar == 'keyword' and len(t) == 1 and t[0].type == 'ident':
        return t[0].lower_value
    if grammar == 'hex6' and len(t) == 1 and t[0].type == 'hash':
        if not re.fullmatch('[0-9a-fA-F]{6}', t[0].value):
            reject()
        return '#' + t[0].value.lower()
    if grammar == 'px_number + solid + hex6' and len(t) == 3:
        if t[1].type != 'ident' or t[1].lower_value != 'solid':
            reject()
        return px(t[0]) + ' solid ' + value([t[2]], 'hex6')
    if grammar == 'repeat_equal_fr_or_explicit_equal_fr':
        if len(t) == 1 and t[0].type == 'function' and t[0].lower_name == 'repeat':
            args = significant(t[0].arguments)
            if len(args) != 3 or args[1].type != 'literal' or args[1].value != ',' or numeric(args[2], 'fr') != '1':
                reject()
            count = numeric(args[0])
        else:
            if not t or len(t) > 3 or any(numeric(token, 'fr') != '1' for token in t):
                reject()
            count = str(len(t))
        if count not in ('1', '2', '3'):
            reject()
        return f'repeat({count},1fr)'
    reject()


def ast_errors(tokens):
    for token in tokens:
        if token.type == 'error':
            reject()
        for key in ('content', 'arguments'):
            nested = getattr(token, key, None)
            if nested is not None:
                ast_errors(nested)


def parse_css_ir(identifier, version, code):
    if identifier not in CSS_IDS or version != 1 or type(version) is not int:
        reject()
    packet = css_packet(identifier)
    preflight(code)
    rules = [n for n in tinycss2.parse_stylesheet(code, skip_comments=False, skip_whitespace=True) if n.type != 'comment']
    ast_errors(rules)
    declarations = 0

    def rule(node, scope):
        nonlocal declarations
        if node.type != 'qualified-rule':
            reject('media' if scope == 'media' else 'syntax')
        prelude = list(node.prelude)
        while prelude and prelude[0].type in ('whitespace', 'comment'):
            prelude.pop(0)
        while prelude and prelude[-1].type in ('whitespace', 'comment'):
            prelude.pop()
        if (len(prelude) != 2 or prelude[0].type != 'literal' or prelude[0].value != '.'
                or prelude[1].type != 'ident' or '.' + prelude[1].value != packet['private_criteria']['required_base_selector']):
            reject('selector')
        # CSS Tree represents empty declarations as Raw; the approved strict profile rejects Raw/recovery.
        started = False
        for token in significant(node.content):
            if token.type == 'literal' and token.value == ';':
                if not started:
                    reject()
                started = False
            else:
                started = True
        nodes = tinycss2.parse_blocks_contents(node.content, skip_comments=True, skip_whitespace=True)
        ast_errors(nodes)
        if any(n.type != 'declaration' for n in nodes):
            reject('media' if scope == 'media' else 'syntax')
        declarations += len(nodes)
        if declarations > 16:
            reject('complexity')
        allowed = packet['grammar']['base_properties' if scope == 'base' else 'media_properties']
        result = {}
        for declaration in nodes:
            if declaration.important:
                reject()
            key = packet['grammar']['aliases'].get(declaration.lower_name, declaration.lower_name)
            if key not in allowed or key in result:
                reject('media' if scope == 'media' else 'properties')
            normalized = value(declaration.value, allowed[key]['value_grammar'])
            if normalized not in allowed[key]['canonical_values']:
                reject()
            result[key] = normalized
        if set(result) != set(allowed):
            reject('media' if scope == 'media' else 'properties')
        return dict(sorted(result.items()))

    if identifier != 'css-07':
        if any(n.type == 'at-rule' for n in rules):
            reject()
        if len(rules) != 1:
            reject('complexity')
        return {'base': rule(rules[0], 'base'), 'media': None}
    if len(rules) > 2:
        reject('complexity')
    if len(rules) != 2 or rules[0].type != 'qualified-rule' or rules[1].type != 'at-rule':
        reject('media')
    media = rules[1]
    condition = significant(media.prelude)
    if media.lower_at_keyword != 'media' or media.content is None or len(condition) != 1 or condition[0].type != '() block':
        reject('media')
    parts = significant(condition[0].content)
    if (len(parts) != 3 or parts[0].type != 'ident' or parts[0].lower_value != 'max-width'
            or parts[1].type != 'literal' or parts[1].value != ':' or numeric(parts[2], 'px') != '600'):
        reject('media')
    nested = tinycss2.parse_blocks_contents(media.content, skip_comments=True, skip_whitespace=True)
    if len(nested) != 1 or nested[0].type != 'qualified-rule':
        reject('media')
    return {'base': rule(rules[0], 'base'), 'media': {'condition': 'max-width:600px', 'declarations': rule(nested[0], 'media')}}


def check_css_mission(identifier, code):
    packet = css_packet(identifier)
    try:
        ir = parse_css_ir(identifier, 1, code)
    except (CssRejected, UnicodeError, RecursionError) as error:
        criterion = error.criterion if isinstance(error, CssRejected) else 'syntax'
    else:
        expected = packet['private_criteria']['required_base_declarations']
        groups = {'width': 'width', 'padding': 'padding', 'border': 'border', 'background-color': 'color',
                  'border-radius': 'radius', 'font-size': 'typography', 'font-weight': 'typography',
                  'line-height': 'typography', 'display': 'flex' if identifier == 'css-05' else 'grid',
                  'flex-direction': 'flex', 'gap': 'gap', 'grid-template-columns': 'grid'}
        failed = {groups[key] for key, target in expected.items() if ir['base'][key] != target}
        if identifier == 'css-07' and ir['media']['declarations'] != packet['private_criteria']['media']['required_declarations']:
            failed.add('media')
        if not failed:
            return []
        criterion = next(c for c in packet['private_criteria']['feedback_criteria'] if c in failed)
    return [{'criterion': criterion, 'message': packet['feedback_messages'][criterion]}]

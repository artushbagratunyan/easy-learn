"""N/N+1 fixtures for lexical/AST/value/event budgets, independent of grading."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]


def boundary_cases():
    result = []
    def pair(name, stage, source_n, source_next, mission='javascript-07', **extra):
        for suffix, code, accepted in [('N', source_n, True), ('N+1', source_next, False)]:
            result.append(dict(id=f'{name}/{suffix}', stage=stage, mission=mission, code=code, accepted=accepted, **extra))
    pair('source8192', 'preflight', ' ' * 8192, ' ' * 8193)
    pair('tokens1024', 'preflight', ';' * 1024, ';' * 1025)
    pair('nesting12', 'preflight', '(' * 12 + '0' + ')' * 12 + ';', '(' * 13 + '0' + ')' * 13 + ';')
    pair('comments1024', 'preflight', '/*' + 'x' * 1020 + '*/', '/*' + 'x' * 1021 + '*/')
    pair('digits6', 'preflight', '999999;', '9999999;')
    pair('string128', 'run', 'console.log("' + '😀' * 128 + '");', 'console.log("' + '😀' * 129 + '");')
    pair('bindings16', 'compile', ''.join(f'const v{i}=0;' for i in range(16)), ''.join(f'const v{i}=0;' for i in range(17)))
    pair('functions4', 'compile', ''.join(f'function f{i}() {{ return 0; }}' for i in range(4)), ''.join(f'function f{i}() {{ return 0; }}' for i in range(5)))
    pair('parameters2', 'compile', 'function f(a,b) { return 0; }', 'function f(a,b,c) { return 0; }')
    pair('statements32', 'compile', 'console.log(0);' * 32, 'console.log(0);' * 33)
    pair('array32', 'compile', 'const a=[' + ','.join(['"x"'] * 32) + '];', 'const a=[' + ','.join(['"x"'] * 33) + '];')
    pair('integer1000000', 'run', 'const a=999999+1;console.log(a);', 'const a=999999+2;console.log(a);')
    def expr(n):
        return '0' if n == 0 else '0+(' + expr(n - 1) + ')'
    pair('depth12', 'compile', 'const a=' + expr(8) + ';', 'const a=' + expr(9) + ';')
    def balanced(leaves, unary=False):
        # For 254 leaves a shallow leaf can gain one Unary node, reaching512.
        def build(n, depth=0):
            if n == 1:
                return ['0', depth]
            a, b = build(n // 2, depth + 1), build(n - n // 2, depth + 1)
            return [a, b]
        tree = build(leaves)
        def leaflist(t):
            return [t] if isinstance(t[0], str) else leaflist(t[0]) + leaflist(t[1])
        if unary:
            min(leaflist(tree), key=lambda x: x[1])[0] = '-0'
        def render(t):
            return t[0] if isinstance(t[0], str) else '(' + render(t[0]) + '+' + render(t[1]) + ')'
        return render(tree)
    pair('nodes512', 'compile', 'const a=' + balanced(254, True) + ';', 'const a=' + balanced(255) + ';')
    pair('stdout16', 'run', 'console.log(0);' * 16, 'console.log(0);' * 17)
    prefix = 'const list=document.querySelector("#list");' + ('console.log("' + 'x' * 127 + '");') * 16
    pair('output2048', 'run', prefix + 'list.textContent="' + 'x' * 16 + '";', prefix + 'list.textContent="' + 'x' * 17 + '";')
    pair('ir_identifier_text2048', 'run', 'const ' + 'a' * 2047 + '=0;', 'const ' + 'a' * 2048 + '=0;')
    listener = 'const query=document.querySelector("#query");function f() {}query.addEventListener("input",f);'
    pair('listeners1', 'run', listener, listener + 'query.addEventListener("input",f);')
    for n in (16, 17):
        result.append(dict(id=f'events16/{"N" if n == 16 else "N+1"}', stage='run', mission='javascript-06', code=listener, events=[''] * n, accepted=n == 16))
    # A four-function acyclic chain exercises the maximum call depth. A fifth
    # function is rejected by the earlier functions gate; runtime depth also has
    # independently tested counter guards in test_js_city.
    chain = ''.join(f'function f{i}() {{ return ' + (f'f{i+1}();' if i < 3 else '0;') + '}' for i in range(4)) + 'console.log(f0());'
    result.append(dict(id='calls4/N', stage='run', mission='javascript-07', code=chain, accepted=True))
    chain5 = ''.join(f'function f{i}() {{ return ' + (f'f{i+1}();' if i < 4 else '0;') + '}' for i in range(5)) + 'console.log(f0());'
    result.append(dict(id='calls4/N+1', stage='run', mission='javascript-07', code=chain5, accepted=False))
    return result


if __name__ == '__main__':
    path = ROOT / 'docs/learning/final-05/js-boundaries.json'
    path.write_text(json.dumps(boundary_cases(), ensure_ascii=True, indent=2) + '\n', encoding='utf-8')
    print(f'Built {len(boundary_cases())} N/N+1 cases.')

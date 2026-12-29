"""Pre-integration P-A parser conformance; parses data, executes no Python source."""
import ast
import json
from pathlib import Path
import re
import subprocess
import sys
from time import perf_counter
import tracemalloc

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
from apps.learning.python_syntax import parse_source, preflight, PythonRejected


def record(value):
    if isinstance(value, ast.AST):
        return {'type': type(value).__name__, **{key: record(v) for key, v in ast.iter_fields(value)}}
    if type(value) is list:
        return [record(v) for v in value]
    return value


def parser_cases():
    text = (ROOT / 'docs/final-sprint/22-python-universe-contract.md').read_text('utf-8')
    cases = [{'id':f'contract-{i}', 'code':s} for i,s in enumerate(re.findall(r'```python\n(.*?)\n```',text,re.S))]
    values = ('0', '1', '-1', '1000000', 'True', 'False', '"Порт"', '"😀"')
    for i,a in enumerate(values):
        cases.append({'id':f'scalar-{i}','code':f'x = {a}\nprint(x)\n'})
    for i,a in enumerate(('a + b * c','(a + b) * c','-a // b % c','a < b < c',
            'a == b != c','a and b and c','a and (b and c)','(a and b) and c',
            'not a or not b','a not in b','a in b','a[0]','a[-1]',
            'range(4)','range(4, 0, -1)','a.get(b, -1)')):
        cases.append({'id':f'expression-{i}','code':f'x = {a}\n'})
    for width in range(33):
        cases.extend([
            {'id':f'list-{width}','code':'x = ['+', '.join(str(i) for i in range(width))+']\n'},
            {'id':f'dict-{width}','code':'x = {'+', '.join(f'"k{i}": {i}' for i in range(width))+'}\n'},
        ])
    for left in ('a','not a','not not a','(not a)','a == b'):
        for middle in ('and','or'):
            for right in ('b','not b','b and c','b or c','(b or c)','not b or c','not (b or c)'):
                cases.append({'id':f'boolean-{len(cases)}','code':f'x = {left} {middle} {right}\n'})
    for i in range(64):
        expression=f'({i} + 1) * 2 // 3 % 4'
        cases.append({'id':f'arithmetic-{i}','code':f'x = {expression}\nprint(x)\n'})
        cases.append({'id':f'conditional-{i}','code':f'x = {i}\nif x < 10:\n    y = 1\nelif x < 20:\n    y = 2\nelse:\n    y = 3\n'})
    cases.extend([
        {'id':'blank-whitespace-eof','code':'x = 0\n   '},
        {'id':'block-whitespace-eof','code':'if True:\n    x=0\n   '},
        {'id':'nested-for','code':'for a in range(2):\n    for b in range(3):\n        x = a + b\n'},
        {'id':'local-scopes','code':'x = 1\ndef f(a):\n    if a > 0:\n        x = 2\n    return x\n'},
        {'id':'implicit-lines','code':'x = (1 +\n    2)\nprint(x)'},
        {'id':'empty-return','code':'def f():\n    return\n'},
        {'id':'comments','code':'# 😀[]\nx = ["#[]"] # \"\n'},
        {'id':'crlf','code':'x = 1\r\nprint(x)\r\n'},
    ])
    return cases


def main():
    (ROOT/'.wave30-qa/final06-parser-research').mkdir(parents=True,exist_ok=True)
    selected, expected = [], []
    timings, peaks = [], []
    for case in parser_cases():
        try:
            start = perf_counter()
            tree, metrics = parse_source(case['code'])
            timings.append((perf_counter()-start)*1000)
            native = record(tree)
        except PythonRejected:
            continue
        tracemalloc.start()
        parse_source(case['code'])
        peaks.append(tracemalloc.get_traced_memory()[1])
        tracemalloc.stop()
        selected.append(case)
        expected.append(native)
    child = subprocess.run(['node','tools/python_cst_research.mjs'],cwd=ROOT,
        input=json.dumps(selected),text=True,encoding='utf-8',capture_output=True,check=True,timeout=60)
    actual = json.loads(child.stdout)
    failures = []
    for case, native, result in zip(selected, expected, actual):
        if result != {'status':'ok','tree':native,'lex':preflight(case['code'])}:
            failures.append(dict(id=case['id'],expected=native,actual=result))
    if failures:
        path=ROOT/'.wave30-qa/final06-parser-research/conformance-failures.json'
        path.write_text(json.dumps(failures,ensure_ascii=False,indent=2),'utf-8')
        raise AssertionError(f'Parser mismatches {len(failures)}; first {failures[0]["id"]}; see {path.name}')
    result=dict(status='PASS',cases=len(selected),ast_data_equal=True,
                python_parse_max_ms=round(max(timings),3),python_allocation_max_bytes=max(peaks),
                source_execution=False,scope='Parser gate only, not runtime/rubrics/resource completeness.')
    print(json.dumps(result,indent=2))
    (ROOT/'.wave30-qa/final06-parser-research/conformance-result.json').write_text(json.dumps(result,indent=2)+'\n','utf-8')


if __name__ == '__main__':
    main()

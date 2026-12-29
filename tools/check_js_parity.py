"""Exact independent server/client model parity; no learner JS execution."""
import json
import os
from pathlib import Path
import subprocess
import sys
from time import perf_counter
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()
from apps.learning.js_bounded import JsRejected, run_model, preflight, compile_program
from apps.learning.js_check import check_js_mission


def main():
    cases = json.loads((ROOT / 'docs/learning/final-05/js-corpus.json').read_text('utf-8'))
    cases += json.loads((ROOT / 'docs/learning/final-05/js-boundaries.json').read_text('utf-8'))
    client = subprocess.run(['node', 'tools/js_client_model.mjs'], cwd=ROOT, input=json.dumps(cases),
                            text=True, encoding='utf-8', capture_output=True, check=True, timeout=120)
    results = json.loads(client.stdout)
    assert len(results) == len(cases)
    timings = []
    for case, result in zip(cases, results):
        try:
            if case.get('stage') == 'preflight':
                expected = dict(status='ok', metrics=preflight(case['code']))
            elif case.get('stage') == 'compile':
                expected = dict(status='ok', metrics=compile_program(case['mission'], case['code'])['metrics'])
            else:
                model = run_model(case['mission'], case['code'], query=case.get('query', ''), events=case.get('events', []), overrides=case.get('overrides'))
                expected = dict(status='ok', model=model)
        except JsRejected as e:
            expected = dict(status=e.kind)
        assert expected == result, (case['mission'], case['id'], expected, result)
        if 'passed' in case:
            start = perf_counter()
            feedback = check_js_mission(case['mission'], case['code'])
            timings.append((perf_counter() - start) * 1000)
            assert (not feedback) == case['passed'], (case['mission'], case['id'], feedback)
    print(f'PASS exact independent JavaScript parity: {len(cases)} inputs; grading max {max(timings):.2f}ms')


if __name__ == '__main__':
    main()

"""Bounded J-A acceptance timing on trusted fixtures; never executes JS source."""
import json
import os
from pathlib import Path
import platform
import statistics
import sys
from time import perf_counter
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()
from apps.learning.js_check import check_js_mission
from apps.learning.js_bounded import run_model


def main():
    cases = [c for c in json.loads((ROOT / 'docs/learning/final-05/js-corpus.json').read_text('utf-8')) if c.get('passed') is True]
    attempts, fixtures = [], []
    for _ in range(3):
        for c in cases:
            start = perf_counter()
            assert not check_js_mission(c['mission'], c['code']), (c['mission'], c['id'])
            attempts.append((perf_counter() - start) * 1000)
            start = perf_counter()
            run_model(c['mission'], c['code'], events=['П', 'Му', 'zzz', '', '<img>', 'п', 'П'] if c['mission'] in ('javascript-06', 'javascript-07') else [])
            fixtures.append((perf_counter() - start) * 1000)
    cpu = platform.processor()
    if Path('/proc/cpuinfo').is_file():
        cpu = next((line.split(':', 1)[1].strip() for line in Path('/proc/cpuinfo').read_text().splitlines() if line.startswith('model name')), cpu)
    result = dict(status='PASS',platform=platform.platform(),python=platform.python_version(),
                  cpu=cpu,logical_cpus=os.cpu_count(),attempts=len(attempts),fixture_scenarios=len(fixtures),
                  attempt_max_ms=round(max(attempts),3),attempt_median_ms=round(statistics.median(attempts),3),
                  fixture_max_ms=round(max(fixtures),3),fixture_median_ms=round(statistics.median(fixtures),3),
                  fixture_target_ms=50,attempt_target_ms=500,
                  note='Fixture measurement includes compilation and up to7 events; synchronous runtime guards do not preempt the external parser.')
    assert max(attempts) <= 500 and max(fixtures) <= 50, result
    print(json.dumps(result,ensure_ascii=True,indent=2))


if __name__ == '__main__':
    main()

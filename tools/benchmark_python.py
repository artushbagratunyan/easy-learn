"""Production-clock repetition of the unchanged exact8192-fuel boundary."""
import json
from pathlib import Path
import statistics
import sys
from time import perf_counter

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from apps.learning.python_bounded import run_model

SOURCE='for i in range(32):\n    for j in range(25):\n        len("")\n        len("")\n        len("")\nprint(0)\nprint(0)\nprint(0)'


def main():
    samples=[]
    for _ in range(30):
        started=perf_counter()
        result=run_model('python-07',SOURCE,trace=False)
        elapsed=(perf_counter()-started)*1000
        assert result['steps']==8192 and result['iterations']==832
        assert elapsed<=50,elapsed
        samples.append(elapsed)
    ordered=sorted(samples)
    evidence=dict(status='PASS',runs=30,fuel=8192,iterations=832,source=SOURCE,
        p50_ms=round(statistics.median(samples),3),p95_ms=round(ordered[28],3),
        max_ms=round(max(samples),3),production_clock_enabled=True,limits_changed=False)
    (ROOT/'docs/final-sprint/evidence/final06b-performance-gate.json').write_text(json.dumps(evidence,indent=2)+'\n','utf-8')
    print(json.dumps(evidence,indent=2))


if __name__=='__main__':main()

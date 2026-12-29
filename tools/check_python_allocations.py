"""Worst-boundary process allocation observations with unmodified live guards."""
import json
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]


def main():
    cases=json.loads((ROOT/'.wave30-qa/final06b-all-quota-cases.json').read_text('utf-8'))
    wanted={'objects-N','slots-N','live_bytes-N','memory-N','trace-N','steps-N','nodes-N','source-N','tokens-N','output-N','snapshots-N'}
    results=[]
    for case in cases:
        if case['id'] not in wanted:continue
        actual=json.loads(subprocess.run([sys.executable,str(ROOT/'tools/python_allocation_worker.py')],cwd=ROOT,input=json.dumps(case),text=True,encoding='utf-8',capture_output=True,check=True,timeout=15).stdout)
        assert actual['status']=='ok',(case['id'],actual)
        assert actual['peak_rss_delta_bytes']<=8*1024*1024,(case['id'],actual)
        results.append(dict(id=case['id'],**actual))
    report=dict(status='PASS',cases=results,max_peak_rss_delta_bytes=max(c['peak_rss_delta_bytes'] for c in results),production_guards_enabled=True,limits_changed=False,scope='Fresh-process OS high-water RSS/working-set delta for worst source boundary fixtures. Reference tracemalloc peaks and logical byte oracle are separate evidence, not conflated with RSS.')
    (ROOT/'docs/final-sprint/evidence/final06b-worst-allocations.json').write_text(json.dumps(report,indent=2)+'\n','utf-8')
    print('PASS worst-boundary fresh-process peak RSS delta: max',report['max_peak_rss_delta_bytes'],'bytes')


if __name__=='__main__':main()

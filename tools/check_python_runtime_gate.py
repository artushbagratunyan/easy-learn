"""Reproducible final model/resource/memory/security gate, no DB publication."""
import json
import hashlib
import os
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]


def main():
    (ROOT/'.wave30-qa').mkdir(exist_ok=True)
    env={**os.environ,'DJANGO_DEBUG':'1','PYTHONIOENCODING':'utf-8'}
    commands=[
        [sys.executable,'tools/build_python_content.py','--check'],
        ['node','tools/sync_python_manifest.mjs','--check'],
        [sys.executable,'tools/build_python_corpus.py','--check'],
        [sys.executable,'tools/check_python_parser.py'],
        [sys.executable,'tools/check_python_parity.py'],
        [sys.executable,'tools/check_python_native_oracle.py'],
        [sys.executable,'tools/check_python_all_quotas.py'],
        [sys.executable,'tools/check_python_resources.py'],
        [sys.executable,'tools/check_python_memory_security.py'],
        [sys.executable,'tools/check_python_heap_oracle.py'],
        [sys.executable,'tools/check_python_allocations.py'],
        [sys.executable,'tools/benchmark_python.py'],
    ]
    for command in commands:subprocess.run(command,cwd=ROOT,env=env,check=True,timeout=120)
    report=dict(status='PASS',scope='Independent models/parser/corpus/native, all40quota evidence under owner rule, logical heap oracle, allocation and production-clock performance; browser and HTTP/publication suites remain separately mandatory',commands=[c[1:] for c in commands],limits_changed=False,owner_redundant_rule_approved=True)
    files=[*sorted((ROOT/'backend/apps/learning').glob('python_*.py')),
        ROOT/'backend/apps/learning/validators.py',ROOT/'backend/apps/learning/registry.py',
        ROOT/'backend/apps/learning/management/commands/publish_python_universe.py',
        ROOT/'frontend/src/components/PythonPreview.jsx',ROOT/'frontend/src/pages/MissionPage.jsx',ROOT/'frontend/vite.config.js',
        *sorted((ROOT/'frontend/src/services').glob('python*')),
        *sorted((ROOT/'docs/learning/final-06').glob('*.json')),
        ROOT/'frontend/package-lock.json',ROOT/'backend/requirements.lock']
    report['source_sha256']={p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
    (ROOT/'docs/final-sprint/evidence/final06b-runtime-gate.json').write_text(json.dumps(report,indent=2)+'\n','utf-8')
    print('PASS complete Python model/resource/memory/security gate; no DB writes/publication')


if __name__=='__main__':main()

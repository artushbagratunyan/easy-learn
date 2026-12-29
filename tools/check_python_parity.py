"""Exact data model comparison; neither side executes learner source natively."""
import json
import os
from pathlib import Path
import subprocess
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from apps.learning.python_bounded import run_model,compile_program
from apps.learning.python_syntax import PythonRejected
from apps.learning.python_check import check_python_mission


def cases():
    corpus=ROOT/'docs/learning/final-06/python-corpus.json'
    if corpus.is_file():return json.loads(corpus.read_text('utf-8'))
    out=[]
    for file in sorted((ROOT/'docs/learning/final-06').glob('python-*-v1.json')):
        p=json.loads(file.read_text('utf-8'))
        for i,code in enumerate([p['reference_solution'],*p['alternative_sources'],p['mission']['starter_code']]):
            out.append(dict(id=f'{file.stem}-{i}',mission=p['mission']['id'],code=code,
                options={'arguments':[['Порт','Музей'],{'Порт':4,'Музей':2},6]} if p['mission']['id']=='python-07' else {}))
    return out


def main():
    corpus=cases()
    child=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(corpus),
        text=True,encoding='utf-8',capture_output=True,check=True,timeout=120)
    results=json.loads(child.stdout)
    failures=[]
    for c,actual in zip(corpus,results):
        try:
            if c.get('stage')=='compile':expected=dict(status='ok',model=compile_program(c['mission'],c['code'])['metrics'])
            else:expected=dict(status='ok',model=run_model(c['mission'],c['code'],**c['options']))
        except PythonRejected as e:expected=dict(status=e.kind)
        if actual!=expected:failures.append(dict(id=c['id'],expected=expected,actual=actual))
        if 'passed' in c:
            passed=not check_python_mission(c['mission'],c['code'])
            if passed!=c['passed']:failures.append(dict(id=c['id'],rubric_expected=c['passed'],rubric_actual=passed))
    if failures:
        path=ROOT/'.wave30-qa/final06-parity-failures.json'
        path.write_text(json.dumps(failures,ensure_ascii=False,indent=2),'utf-8')
        raise AssertionError(f'{len(failures)} mismatches; first {failures[0]["id"]}; see {path.name}')
    print(f'PASS exact independent Python parity: {len(corpus)} inputs')


if __name__=='__main__':main()

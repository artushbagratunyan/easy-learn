"""Compare data models with static trusted native references, never learner code."""
import hashlib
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
from apps.learning.python_bounded import run_model


def main():
    native=subprocess.run([sys.executable,'-I',str(ROOT/'tools/python_approved_native.py')],
        text=True,encoding='utf-8',capture_output=True,check=True,timeout=10)
    result=json.loads(native.stdout)
    sources={}
    for file in sorted((ROOT/'docs/learning/final-06').glob('*-v1.json')):
        packet=json.loads(file.read_text('utf-8'))
        for index,source in enumerate([packet['reference_solution'],*packet['alternative_sources']]):
            key=f'{packet["mission"]["id"]}/{index}'
            assert hashlib.sha256(source.encode()).hexdigest()==result['hashes'][key],key
            sources[key]=source
    corpus=[]
    for i,case in enumerate(result['results']):
        source=sources[f'{case["mission"]}/{case["index"]}']
        options={**case['options'],'trace':False}
        snapshot=run_model(case['mission'],source,**options)['snapshot']
        actual={key:snapshot[key] for key in ('stdout','returned')}
        assert actual==case['outcome'],(i,actual,case)
        corpus.append(dict(mission=case['mission'],code=source,options=options))
    client=subprocess.run(['node','tools/python_client_model.mjs'],cwd=ROOT,input=json.dumps(corpus),
        text=True,encoding='utf-8',capture_output=True,check=True,timeout=30)
    for i,(actual,expected) in enumerate(zip(json.loads(client.stdout),result['results'],strict=True)):
        assert actual['status']=='ok',(i,actual)
        snapshot=actual['model']['snapshot']
        assert {k:snapshot[k] for k in ('stdout','returned')}==expected['outcome'],(i,actual,expected)
    evidence=dict(status='PASS',trusted_sources=len(sources),fixture_runs=len(corpus),
        compared_models=['server','client'],native_version=sys.version.split()[0],
        scope='Only static approved positive references/alternatives. No learner source, fuzz mutation, or arbitrary corpus is executed natively.',
        source_hashes=result['hashes'])
    (ROOT/'docs/final-sprint/evidence/final06b-native-oracle.json').write_text(json.dumps(evidence,indent=2)+'\n','utf-8')
    print(f'PASS native trusted oracle: {len(sources)} sources, {len(corpus)} fixtures, both independent models')


if __name__=='__main__':main()

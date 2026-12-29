"""Deterministic source-data corpus; never executes generated Python source."""
import json
import sys
from pathlib import Path
import random
ROOT=Path(__file__).resolve().parents[1]


def main():
    cases=[]
    packets={n:json.loads((ROOT/f'docs/learning/final-06/python-0{n}-v1.json').read_text('utf-8')) for n in range(2,8)}
    def add(n,name,code,passed=None,options=None):
        case=dict(mission=f'python-0{n}',id=name,code=code,options=options or ({'arguments':[['Порт','Музей'],{'Порт':4,'Музей':2},6]} if n==7 else {}))
        if passed is not None:case['passed']=passed
        cases.append(case)
    positives={n:[p['reference_solution'],*p['alternative_sources']] for n,p in packets.items()}
    positives[2].append(positives[2][0].replace('water % travelers','water - share * travelers'))
    positives[3].extend([positives[3][0].replace('< 0','<= -1').replace('< 20','<= 19'),
        'temperature = 12\nif temperature >= 20:\n    print("Тепло")\nelif temperature >= 0:\n    print("Прохладно")\nelse:\n    print("Мороз")'])
    for replacement in ('pack[-2] = "Компас"','slot=1\npack[slot] = "Компас"','bag=pack\nbag[1] = "Компас"'):
        positives[4].append(positives[4][0].replace('pack[1] = "Компас"',replacement))
    for expression in ('total = total + amount','total = amount + total'):
        positives[5].append(positives[5][0].replace('total += amount',expression))
    positives[6].extend([positives[6][0].replace('print(routes.get(query, -1))','distance=routes.get(query,-1)\nprint(distance)'),
        positives[6][0].replace('routes["Порт"] = 6','new_distance=6\nroutes["Порт"]=new_distance'),
        positives[6][0].replace('routes["Порт"] = 6','mapping=routes\nmapping["Порт"]=6')])
    positives[7].extend([positives[7][0].replace('if total > budget:\n        return -1\n    return total','if total <= budget:\n        return total\n    else:\n        return -1'),
        positives[7][0].replace('stops','route').replace('costs','distances').replace('budget','limit')])
    for n,sources in positives.items():
        for i,source in enumerate(sources):add(n,f'P-{i}',source,True)
        add(n,'N-starter',packets[n]['mission']['starter_code'],False)
    changes={
     2:[('water = 17','water = 18'),('water // travelers','water % travelers'),('water % travelers','2'),('print(share)\nprint(remaining)','print(remaining)\nprint(share)')],
     3:[('temperature < 0','temperature <= 0'),('temperature < 20','temperature <= 20'),('print("Тепло")','print("Мороз")')],
     4:[('pack[1] =','pack[0] ='),('print(pack[1])','print("Компас")'),('print(len(pack))','print(3)'),('pack[1] = "Компас"','pack[1] = "Компас"\npack[1] = "Компас"')],
     5:[('total = 0','total = 1'),('total += amount','total = amount'),('print(total)','print(9)'),('for amount in supplies:','for amount in [2,3,4]:')],
     6:[('routes["Порт"] = 6','routes["Музей"] = 6'),('get(query, -1)','get(query, 0)'),('print(len(routes))','print(2)'),('get(query, -1)','get("Порт", -1)')],
     7:[('total > budget','total >= budget'),('total += costs[stop]','total = costs[stop]'),('return total','print(total)'),('return -1','return 0')],
    }
    for n,mutations in changes.items():
        for i,(old,new) in enumerate(mutations):add(n,f'N-rubric-{i}',positives[n][0].replace(old,new),False)
    attacks=['import os','print(eval("1"))','print(__builtins__)','x=object.__class__','while True:\n    print(1)',
        'x=2 ** 1000000','x="x" * 1000000000','x=1e100','x=01','x="a" "b"',
        'if False:\n    print(secret)','x=[1]\nprint(x[True])','x=[[1]]','x={"a":1,"a":2}',
        'def f():\n    return f()\nf()','x="\\u0000"','x="\ud800"','x=1\\\n+2','x = ',
        'print(1)\n    print(2)','x='+'('*13+'1'+')'*13]
    for n in range(2,8):
        for i,source in enumerate(attacks):add(n,f'A-{i}',source,False)
    rng=random.Random(606)
    fragments=['\n# comment','\n_probe=0','\nprint(0)','\nif False:\n    print(0)','\n_probe="<img onerror=alert(1)>"',
        '\n_probe=[1,2,3]','\n_probe={"__class__":1}','\nprint(1 // 0)','\nprint("😀")','\nprint(True == 1)']
    while len(cases)<1200:
        n=rng.randrange(2,8)
        source=rng.choice(positives[n])
        for _ in range(rng.randrange(1,4)):source+=rng.choice(fragments)
        source+='\n# '+str(len(cases))
        add(n,f'M-{len(cases)}',source)
    path=ROOT/'docs/learning/final-06/python-corpus.json'
    encoded=json.dumps(cases,ensure_ascii=True,indent=2)+'\n'
    if '--check' in sys.argv:
        if path.read_text('utf-8')!=encoded:raise AssertionError('Deterministic corpus drift')
    else:path.write_text(encoded,'utf-8')
    print(f'PASS generated {len(cases)} deterministic source-data cases; native execution is not used.')


if __name__=='__main__':main()

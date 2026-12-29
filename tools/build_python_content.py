"""Package approved contract22 text verbatim; does not register/publish runtime."""
import json
import sys
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[1]
APPROVED='a6d5d6af9d106d3846f04f9e670bc4ea7c345e58'
PREREQUISITES={2:['python-01'],3:['python-02'],4:['python-01'],
               5:['python-02','python-04'],6:['python-04'],
               7:[f'python-0{i}' for i in range(2,7)]}
RUBRICS={
 2:dict(inputs='Сохрани water=17 и travelers=5; входы не переназначаются.',division='Вычисли share через water // travelers.',remainder='Вычисли remaining через % или water - share * travelers.',output='Выведи share и remaining двумя print в этом порядке.'),
 3:dict(input='Сохрани исходное temperature=12.',branches='Используй одну цепочку if/elif/else с двумя сравнениями температуры.',boundaries='Меньше0 — Мороз; от0 до20 исключительно — Прохладно; от20 — Тепло.',preserve='Не изменяй temperature и выводи одну строку на выбранном пути.'),
 4:dict(list='Создай pack: Карта, Камень, Фонарь.',replace='Один раз замени только второй элемент на Компас.',preserve='Сохрани первый/последний элементы и длину списка.',output='Выведи изменённый элемент списка, затем len(pack).'),
 5:dict(input='Сохрани supplies=[2,3,4] без изменения элементов.',loop='Пройди supplies одним for или индексами range(len(supplies)).',accumulator='Начни total с0 до цикла; прибавляй каждый элемент к прежнему total.',output='Один раз выведи total после цикла; пустой список должен давать0.'),
 6:dict(inputs='Сохрани routes={Порт:4,Музей:2} и query=Порт.',update='Одной записью по ключу обнови Порт до6.',preserve='Сохрани остальные ключи, порядок, длину2 и query.',lookup='Ищи по query через get с default -1 или membership и index.',output='Выведи найденное значение/default, затем len(routes).'),
 7:dict(function='Определи plan_trip с тремя позиционными параметрами.',integration='Соедини for, накопление, словарь и условия с return.',cases='Верни сумму, если все маршруты известны и сумма не больше budget; иначе -1.',preserve='Не печатай и не изменяй входные коллекции или globals; каждый вызов независим.'),
}
COMMON=dict(syntax='Проверь синтаксис Python: скобки, двоеточия и отступы.',
 unsupported='Эта запись не поддерживается учебным профилем. Это не обязательно ошибка синтаксиса Python.',
 complexity='Превышен лимит учебной модели. Сократи программу, данные или вычисления.',
 runtime='Проверь типы, индексы, ключи и порядок вычислений.')


def between(text,start,end):
    return text.split(start,1)[1].split(end,1)[0].strip()


def main():
    text=(ROOT/'docs/final-sprint/22-python-universe-contract.md').read_text('utf-8')
    directory=ROOT/'docs/learning/final-06'
    directory.mkdir(parents=True,exist_ok=True)
    for n in range(2,8):
        identifier=f'python-0{n}'
        section=text.split(f'## Python-0{n}/v1 — ',1)[1].split('\n## ',1)[0]
        title=section.splitlines()[0]
        codes=re.findall(r'```python\n(.*?)\n```',section,re.S)
        assert len(codes)>=2
        hints=between(section,'**Подсказки:**','**Эталон:**')
        hints=[p.strip() for p in re.split(r'(?:^|\s)[123]\.\s',hints) if p.strip()]
        assert len(hints)==3,(identifier,hints)
        objective=between(section,'**Цель:**','**Prerequisites:**')
        instructions=between(section,'**Задание:**','**Starter:**')
        theory=between(section,'**Теория ученику.**','**Задание:**')
        criteria=between(section,'**Серверные критерии:**','**Отрицательные:**')
        packet=dict(approved_contract=APPROVED,status='APPROVED_V1_CONTENT',
            mission=dict(id=identifier,track='python',lesson='python-foundations',title=title,
                objective=objective,description=f'Практика Python Universe: {title}.',
                instructions=instructions,explanation=theory,starter_code=codes[0],hints=hints,
                expected_behavior=criteria,check_type='python_bounded',public_criteria=list(RUBRICS[n].values()),
                order=n,difficulty='advanced' if n==7 else 'basic',content_version=1,
                prerequisites=PREREQUISITES[n]),
            lessonContent=f'## {title}\n\n{theory}\n\n{instructions}',
            reference_solution=codes[1],alternative_sources=codes[2:],
            server_criteria=criteria,negative_specification=between(section,'**Отрицательные:**','**Adversarial:**'),
            adversarial_specification=between(section,'**Adversarial:**','**Preview:**'),
            preview_specification=between(section,'**Preview:**','**Профиль:**'),
            supported_profile=section.split('**Профиль:**',1)[1].strip(),
            approved_section=section,feedback_criteria=[*COMMON,*RUBRICS[n]],feedback_messages={**COMMON,**RUBRICS[n]})
        path=directory/f'{identifier}-v1.json'
        encoded=json.dumps(packet,ensure_ascii=False,indent=2)+'\n'
        if '--check' in sys.argv:
            if path.read_text('utf-8')!=encoded:raise AssertionError(f'Approved packet drift: {identifier}')
        else:path.write_text(encoded,'utf-8')
    print('PASS six approved content packages created; no runtime registration, graph mutation or DB publication.')


if __name__=='__main__':
    main()

"""Build the approved FINAL-05 packets. Does not publish or execute code."""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
APPROVAL = '30b96be39b93a042de932a120199dc346fdaca87'
COMMON = ('Учебная среда поддерживает ограниченный JavaScript: let/const, целые числа, строки, '
          'массивы строк и перечисленные в задании операции. Это стандартные конструкции JavaScript, '
          'но не все возможности языка доступны. Циклы, стрелочные функции, объекты, async, сеть, '
          'cookie/storage и произвольный DOM не поддерживаются. Исходник до 8192 UTF-8 байт, '
          'строка до 128 символов, массив до 32 элементов. Ставь точки с запятой и фигурные скобки. '
          'Валидный JS за пределами этого профиля не считается синтаксической ошибкой. '
          'Preview — модель данных, а не запуск программы в браузере; зачёт подтверждает сервер.')
PREREQS = {2: ['javascript-01'], 3: ['javascript-02'], 4: ['javascript-02'],
           5: ['javascript-03', 'javascript-04'],
           6: ['html-05', 'javascript-04', 'javascript-05'],
           7: [f'javascript-0{i}' for i in range(1, 7)]}
CRITERIA = {
 2: ['initial', 'update', 'output'], 3: ['input', 'branches', 'boundary'],
 4: ['array', 'replace', 'preserve', 'output'], 5: ['function', 'search', 'cases'],
 6: ['fixture', 'event', 'filter', 'render', 'sequence'],
 7: ['state', 'functions', 'event', 'empty', 'count', 'sequence'],
}
MESSAGES = dict(syntax='Не удалось разобрать JavaScript. Проверь кавычки, скобки и запись команды.',
 unsupported='Эта запись не поддерживается учебной средой. Это не обязательно синтаксическая ошибка JavaScript. Сверься с ограничениями и условием.',
 complexity='Достигнут лимит учебной среды: размер, вложенность, коллекция, вычисления или вывод. Сократи решение.',
 initial='Сохрани let steps = 4; — начальное число шагов.', update='Обнови steps: прочитай прежнее значение и прибавь 3.',
 output='Выведи вычисленные значения через console.log в указанном порядке.',
 input='Сохрани const water = 5;: проверка подставит другие значения в этот вход.',
 branches='Нужны две ветви if/else с условием, которое читает water.',
 boundary='При water >= 3 выведи «Можно идти», иначе «Нужна вода». Проверь равенство 3.',
 array='Сохрани исходный массив finds из условия.', replace='Измени только второй элемент массива: индекс 1.',
 preserve='Первый и третий элементы должны сохраниться; длина массива равна 3.',
 function='Определи findPlace с двумя параметрами.', search='Функция должна возвращать первый индекс совпадения или -1, не меняя массив.',
 cases='Проверь поиск первого элемента, отсутствие результата, пустой массив и дубликаты.',
 fixture='Сохрани places и привязки к готовым #query/#list из заготовки.',
 event='Подпишись один раз на input и вызови обработчик при старте.',
 filter='Используй filter с именованной функцией, которая проверяет includes(query.value).',
 render='Покажи вычисленный список через textContent и join(", ").',
 sequence='Результат должен обновляться после ввода, пустого запроса и повторного поиска.',
 state='Сохрани places; обновляй visible заново через filter при каждом поиске.',
 functions='Используй именованные функции фильтра и обновления интерфейса.',
 empty='При нуле совпадений покажи «Ничего не найдено», иначе список.',
 count='Количество результатов должно совпадать с visible.length, включая 0.')


def packets():
    text = (ROOT / 'docs/final-sprint/17-javascript-city-contract.md').read_text('utf-8')
    result = []
    for n in range(2, 8):
        section = text.split(f'## JS-0{n} — ', 1)[1].split('\n## ', 1)[0]
        title = section.splitlines()[0]
        objective = section.split('**Цель:**', 1)[1].split('**Теория', 1)[0].strip()
        theory = section.split('**Теория', 1)[1].split(':**', 1)[1].split('**Задание:**', 1)[0].strip()
        instructions = section.split('**Задание:**', 1)[1].split('Starter:', 1)[0].strip()
        starter, reference = re.findall(r'```js\n(.*?)\n```', section, re.S)
        hints = section.split('Подсказки:', 1)[1].split('Эталон:', 1)[0].strip()
        hints = [x.strip() for x in re.split(r'(?:^|\s)[123]\.\s', hints) if x.strip()]
        assert len(hints) == 3
        mission = dict(id=f'javascript-0{n}', track='javascript', lesson='javascript-foundations',
                       title=title, objective=objective, description='Практика JavaScript City: ' + title + '.',
                       instructions=instructions, explanation=theory + '\n\n' + COMMON,
                       starter_code=starter, hints=hints, expected_behavior=objective + ' Подробные случаи перечислены в инструкции и публичных критериях.',
                       check_type='js_bounded', public_criteria=[MESSAGES[x] for x in CRITERIA[n]],
                       order=n, difficulty='advanced' if n == 7 else 'basic', content_version=1, prerequisites=PREREQS[n])
        result.append(dict(mission=mission, lessonContent=f'## {title}\n\n{theory}\n\n{instructions}',
                           reference_solution=reference, approved_contract=APPROVAL,
                           alternatives=section.split('**Альтернативы:**', 1)[1].split('**Профиль:**', 1)[0].strip(),
                           test_specification=section.split('**Критерии:**', 1)[-1] if '**Критерии:**' in section else section.split('**Серверные критерии:**', 1)[-1],
                           feedback_criteria=['syntax', 'unsupported', 'complexity', *CRITERIA[n]],
                           feedback_messages={x: MESSAGES[x] for x in ['syntax', 'unsupported', 'complexity', *CRITERIA[n]]}))
    return result


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--check', action='store_true')
    check = args.parse_args().check
    for p in packets():
        dest = ROOT / f"docs/learning/final-05/{p['mission']['id']}-v1.json"
        content = json.dumps(p, ensure_ascii=False, indent=2) + '\n'
        if check:
            assert dest.read_text('utf-8') == content, dest
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(content, encoding='utf-8')
    print('PASS six approved JavaScript content packets' if check else 'Built six JavaScript packets (not published).')

"""Deterministic test inputs; independent expected outcomes, no native learner execution."""
import json
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parents[1]


def cases():
    result = []
    def add(n, label, source, passed=None, **options):
        row = dict(mission=f'javascript-0{n}', id=label, code=source, **options)
        if passed is not None:
            row['passed'] = passed
        result.append(row)
    refs = {}
    for n in range(2, 8):
        p = json.loads((ROOT / f'docs/learning/final-05/javascript-0{n}-v1.json').read_text('utf-8'))
        refs[n] = r = p['reference_solution']
        add(n, 'P-reference', r, True)
        add(n, 'N-starter', p['mission']['starter_code'], False)
        add(n, 'P-comments', '/* UTF-8: модель */\n' + r + '\n// done', True)
        add(n, 'P-single-quotes', r.replace('"', "'"), True)
    add(2, 'P-plus-equals', refs[2].replace('steps = steps + 3', 'steps += 3'), True)
    add(2, 'P-reverse-add', refs[2].replace('steps + 3', '3 + steps'), True)
    add(2, 'N-hardcode', 'let steps = 4; console.log(7);', False)
    add(2, 'N-log-literal', refs[2].replace('console.log(steps)', 'console.log(7)'), False)
    add(3, 'P-reverse-compare', refs[3].replace('water >= 3', '3 <= water'), True)
    add(3, 'P-inverted-branch', refs[3].replace('water >= 3', 'water < 3').replace('Можно идти', 'TEMP').replace('Нужна вода', 'Можно идти').replace('TEMP', 'Нужна вода'), True)
    add(3, 'N-boundary', refs[3].replace('>= 3', '> 3'), False)
    add(4, 'P-local-index', refs[4].replace('finds[1] =', 'const index = 1;\nfinds[index] ='), True)
    add(4, 'P-let', refs[4].replace('const finds', 'let finds'), True)
    add(4, 'N-hardcoded-output', refs[4].replace('console.log(finds[1])', 'console.log("Компас")'), False)
    add(5, 'P-local-result', refs[5].replace('return items.indexOf(query);', 'const index = items.indexOf(query);\n  return index;'), True)
    add(5, 'P-explicit-if', refs[5].replace('return items.indexOf(query);', 'const index = items.indexOf(query);\n  if (index === -1) { return -1; } else { return index; }'), True)
    add(5, 'P-renamed-parameters', refs[5].replace('items', 'entries').replace('query', 'search'), True)
    add(5, 'N-hardcoded-search', refs[5].replace('items.indexOf(query)', '1'), False)
    add(6, 'P-renamed-functions', refs[6].replace('matchesQuery', 'fits').replace('applyFilter', 'renderPlaces').replace('matches =', 'found =').replace('matches.join', 'found.join'), True)
    add(6, 'P-local-query', refs[6].replace('return place.includes(query.value);', 'const text = query.value;\n  return place.includes(text);'), True)
    add(6, 'N-click', refs[6].replace('"input"', '"click"'), False)
    add(6, 'N-no-listener', refs[6].replace('query.addEventListener("input", applyFilter);', ''), False)
    add(7, 'P-reverse-empty', refs[7].replace('visible.length === 0', 'visible.length > 0').replace('list.textContent = "Ничего не найдено";', 'TEMP').replace('list.textContent = visible.join(", ");', 'list.textContent = "Ничего не найдено";').replace('TEMP', 'list.textContent = visible.join(", ");'), True)
    add(7, 'P-branch-count', refs[7].replace('list.textContent = "Ничего не найдено";', 'list.textContent = "Ничего не найдено";\n    count.textContent = visible.length;').replace('list.textContent = visible.join(", ");', 'list.textContent = visible.join(", ");\n    count.textContent = visible.length;').replace('  count.textContent = visible.length;\n}', '}'), True)
    add(7, 'N-hardcoded-count', refs[7].replace('count.textContent = visible.length;', 'count.textContent = 3;'), False)
    add(7, 'N-no-startup', refs[7].rsplit('update();', 1)[0], False)
    attacks = ['while (true) {}', 'for (;;) {}', 'fetch("/api/progress/");', 'document.cookie;',
        'localStorage.getItem("key");', 'console.constructor;', 'const x = {};',
        'const f = () => 1;', 'eval("1");', 'new Function("return 1");',
        'function recurse() { return recurse(); }', 'const x = ["x",,];',
        'if (false) { globalThis; }', 'if (false) { unknownName; }',
        'document.querySelector("body");', 'const x = "\\u0061";',
        'console.log(1234567);', '/*' + 'x' * 1021 + '*/',
        'const x = "' + 'x' * 129 + '";', '(' * 13 + '1' + ')' * 13 + ';',
        'const x = "</script><img onerror=alert(1)>";',
        'let x = 1; x = x = x = 2;', 'const x = `template`;',
        'const x = /regex/;', 'const x = 1e6;', 'const x = 0x10;',
        'const x = 1.5;', 'const x = 1;\n//\u2028' + '(' * 13 + '0' + ')' * 13 + ';']
    # A harmless string containing markup is data, not an attack rejection.
    attacks.remove('const x = "</script><img onerror=alert(1)>";')
    for n in range(2, 8):
        for i, attack in enumerate(attacks):
            add(n, f'A-{i:02}', refs[n] + '\n' + attack, False)
        for i, bad in enumerate((refs[n] + ')', refs[n] + '/*', 'x' * 8193, '\ud800', refs[n] + '\0')):
            add(n, f'A-malformed-{i}', bad, False)
        for i, stress in enumerate(('console.log(' + '- ' * 510 + '1);',
                'let x=0;x=' + 'x=' * 400 + '0;',
                'let x=0;console.log(x' + '.length' * 400 + ');',
                'console.log(' + '0+' * 400 + '0);')):
            add(n, f'A-parser-stress-{i}', stress, False)
    for n in (6, 7):
        for query in ('', 'П', 'Му', 'zzz', 'п', '<img>', '😀', 'x' * 128, 'x' * 129):
            add(n, f'M-query-{len(result)}', refs[n], None, query=query, events=['П', '', 'zzz', 'Му'])
    rng = random.Random(5505)
    for n in range(2, 8):
        for i in range(120):
            source = refs[n];pos = rng.randrange(len(source) + 1)
            text = rng.choice([' ', '/**/', '\n', '{', '}', '(', ')', ';', ':', '\\', '<', '0', 'e', '\x00', 'é', '[', ']'])
            add(n, f'F-{i:03}', source[:pos] + text + source[pos:])
    return result


if __name__ == '__main__':
    dest = ROOT / 'docs/learning/final-05/js-corpus.json'
    dest.write_text(json.dumps(cases(), ensure_ascii=True, indent=2) + '\n', encoding='utf-8')
    print(f'Built {len(cases())} JavaScript corpus inputs.')

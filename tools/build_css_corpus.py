"""Shared golden data from approved contracts; no production parser used to derive expected IR."""
import itertools
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STARTERS = {
    2: {'width': '140px', 'padding': '0', 'border': '1px solid #6d28d9'},
    3: {'background-color': '#ffffff', 'border-radius': '0', 'padding': '8px'},
    4: {'font-size': '16px', 'font-weight': '400', 'line-height': '1'},
    5: {'display': 'block', 'flex-direction': 'column', 'gap': '0'},
    6: {'display': 'grid', 'grid-template-columns': 'repeat(2,1fr)', 'gap': '0'},
    7: {'display': 'grid', 'grid-template-columns': 'repeat(3,1fr)', 'gap': '12px'},
}


def ir(base, media=None):
    return {'base': dict(sorted(base.items())), 'media': None if media is None else {
        'condition': 'max-width:600px', 'declarations': {'grid-template-columns': media}}}


def source(selector, base, media=None):
    css = selector + '{' + ''.join(f'{k}:{v};' for k, v in base.items()) + '}'
    if media is not None:
        css += '@media(max-width:600px){' + selector + '{grid-template-columns:' + media + ';}}'
    return css


def corpus():
    result = []
    for n in range(2, 8):
        p = json.loads((ROOT / f'docs/learning/final-04/css-0{n}-v1.json').read_text('utf-8'))
        identifier, selector = p['mission']['id'], p['grammar']['selectors'][0]
        target = ir(p['private_criteria']['required_base_declarations'], 'repeat(1,1fr)' if n == 7 else None)
        reference = p['reference_solution']

        def add(label, code, expected=None):
            result.append({'mission': identifier, 'id': label, 'code': code, 'ir': expected,
                           'passed': expected is not None and expected == target})

        for kind in ('positive', 'negative'):
            for case in p['test_cases'][kind]:
                expected = target if kind == 'positive' else ir(STARTERS[n], 'repeat(2,1fr)' if n == 7 else None) if case['id'] == 'N01-starter' else None
                add(case['id'], case['code'], expected)
        keys = list(p['grammar']['base_properties'])
        domains = [p['grammar']['base_properties'][key]['canonical_values'] for key in keys]
        for index, values in enumerate(itertools.product(*domains)):
            for media in (['repeat(1,1fr)', 'repeat(2,1fr)'] if n == 7 else [None]):
                base = dict(zip(keys, values))
                add(f'ENUM-{index}-{media}', source(selector, base, media), ir(base, media))
        first_key, first_value = next(iter(p['private_criteria']['required_base_declarations'].items()))

        def replace_value(value):
            return reference.replace(f'{first_key}: {first_value}', f'{first_key}: {value}', 1)

        for index, value in enumerate(['url(https://evil.invalid/x)', 'url(/api/progress/)', 'url(data:text/css,x)',
                'url(blob:https://evil.invalid/x)', 'url(file:///x)', 'image-set(url(https://evil.invalid/x) 1x)',
                'var(--secret)', 'attr(data-token)', 'calc(1px + 1px)', 'minmax(0,1fr)',
                'expression(alert(1))', r'u\72l(https://evil.invalid/x)', '1e9px', '-1px', '+1px',
                'NaN', 'Infinity', '999999999px', '9' * 20000 + 'px', '-'+ '9'*10000+'px',
                'repeat(3,repeat(3,1fr))', 'repeat(3,minmax(0,1fr))', 'repeat(auto-fit,1fr)',
                '1px/**/px', '1 px', '#fff', 'inherit', 'revert', 'initial', 'unset']):
            add(f'S-value-{index}', replace_value(value))
        for index, attack in enumerate(['@import "https://evil.invalid/x.css";', '@font-face{font-family:x;src:url(https://evil.invalid/f)}',
                '@supports(display:grid){.other{display:grid}}', '@layer x{}', '@property --x{syntax:"*"}',
                '@keyframes x{from{opacity:0}to{opacity:1}}', '@namespace x "x";', '@charset "UTF-8";',
                '<!-- x -->', '</style><script>parent.document.body.dataset.bad=1</script>',
                '-->', '\x00', '\x0b', '\x7f', '\ud800', '\ufeff', '/* unclosed',
                '\\', '"', 'extra', '}', '(']):
            add(f'S-append-{index}', reference + attack)
        for index, select in enumerate(['body', '*', '#app', '[data-token]', selector + ':visited', selector + ':has(*)',
                selector + ',' + selector, selector + ' .member', selector + '>div', selector + '+div',
                '.' + selector[1:].upper(), './**/' + selector[1:], '. ' + selector[1:], '.\n' + selector[1:],
                r'.t\65 am', '&', 'svg|div', selector + ':is(*)']):
            add(f'S-selector-{index}', reference.replace(selector, select, 1))
        for index, declaration in enumerate(['--x:red;', 'content:attr(data-token);', 'background-image:url(https://evil.invalid/x);',
                '__proto__:x;', 'constructor:x;', 'font-family:x;', 'position:fixed;', 'width:1px!important;',
                f'{first_key}:{first_value};', f'{first_key}:{first_value} !/**/important;']):
            add(f'S-declaration-{index}', reference.replace('{', '{'+declaration, 1))
        add('S-depth5', reference.replace('{', '{'+ '{'*4, 1) + '}'*4)
        add('S-declarations17', reference.replace('{', '{'+ 'a:0;'*17, 1))
        add('S-tokens2049', reference.replace('{', '{'+';'*2049, 1))
        add('S-rules3', reference + selector+'{gap:0;}'+selector+'{gap:0;}')
        add('S-comments2048', reference+'/*'+'я'*1022+'*/', target)
        add('S-comments2050', reference+'/*'+'я'*1023+'*/')
        add('S-comment-backslash', reference+'/*\\*/')
        add('S-comment-html', reference+'/*<*/')
        for size in (32768, 32769):
            add(f'S-bytes{size}', reference+' '*(size-len(reference.encode('utf-8'))), target if size==32768 else None)
        add('P-external-comment', '/*😀*/\n'+reference+'\n/* ок */', target)
        add('P-property-comment', reference.replace(':', ' /* ok */ : /* ok */ '), target)
        add('P-selector-comment', reference.replace(selector, '/*c*/'+selector+'/*c*/'), target)
        if n == 7:
            for index, query in enumerate(['(max-width:599px)', '(max-width:601px)', '(max-width:600.001px)',
                    '(min-width:600px)', '(width<=600px)', 'not screen', '(max-width:600px),screen',
                    '(max-width:600px) and (orientation:portrait)', '((max-width:600px))']):
                add(f'S-media-{index}', reference.replace('(max-width: 600px)', query))
    return result


if __name__ == '__main__':
    path = ROOT / 'docs/learning/final-04/css-parity-corpus.json'
    expected = json.dumps(corpus(), ensure_ascii=True, indent=2) + '\n'
    import sys
    if '--check' in sys.argv:
        if path.read_text('utf-8') != expected:
            sys.exit('CSS corpus drift')
    else:
        path.write_text(expected, encoding='utf-8')
    print(f'PASS {len(corpus())} golden CSS vectors (approved + enums + adversarial)')

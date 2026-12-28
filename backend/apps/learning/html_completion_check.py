"""Approved HTML-05–07: bounded data parsing, explicit tokens, no execution/fetch."""
from html5lib import HTMLParser, getTreeBuilder
from html5lib._tokenizer import HTMLTokenizer
from html5lib.constants import tokenTypes
from html5lib.html5parser import ParseError

from .html_check import children, element_sequence, explicit_fragment, issue, text_only
from .html_island_check import LINK_HREF, LINK_TEXT, MAP_ALT, MAP_SRC, normalize, text

CARD = ('div', [('h2', 'Исследователь'), ('p', 'Имя: Мира'), ('p', 'Роль: картограф')])
LANDMARKS = [
    ('header', [('h1', 'Маяк острова')]),
    ('main', [('h2', 'Выбери тропу'), ('ul', [('li', value) for value in
     ('Лесная тропа', 'Береговая тропа', 'Горная тропа')])]),
    ('footer', [('p', 'До встречи у маяка!')]),
]
BODY = [
    ('header', [('h1', 'База исследователя')]),
    ('main', [('h2', 'Снаряжение'), ('p', 'Всё готово к путешествию.'),
              ('ul', [('li', 'Карта'), ('li', 'Фонарь')]), CARD,
              ('a', LINK_TEXT), ('img', '')]),
    ('footer', [('p', 'До встречи на острове!')]),
]


def shape(nodes, specs):
    if not element_sequence(nodes, [tag for tag, _ in specs]):
        return False
    return all(text_only(node) if isinstance(value, str) else shape(children(node), value)
               for node, (_, value) in zip(nodes, specs))


def exact_text(nodes, specs):
    return all(text(node) == value if isinstance(value, str) else exact_text(children(node), value)
               for node, (_, value) in zip(nodes, specs))


def fragment(code, allowed):
    if len(code.encode('utf-8')) > 32768:
        raise ParseError
    return children(explicit_fragment(code, allowed))


def check_card(code):
    try:
        nodes = fragment(code, {'div', 'h2', 'p'})
    except (ParseError, UnicodeError, RecursionError):
        return issue('syntax', 'Проверь парные теги и вложенность. Атрибуты не нужны.')
    if not shape(nodes, [CARD]):
        return issue('grouping', 'Один div должен содержать h2 и два p в этом порядке.')
    if not exact_text(nodes, [CARD]):
        return issue('text', 'Сохрани заголовок и обе строки карточки исследователя.')
    return []


def check_landmarks(code):
    try:
        nodes = fragment(code, {'header', 'main', 'footer', 'h1', 'h2', 'p', 'ul', 'li'})
    except (ParseError, UnicodeError, RecursionError):
        return issue('syntax', 'Закрой все теги явно; используй элементы задания без атрибутов.')
    if not shape(nodes, LANDMARKS):
        return issue('landmarks', 'Нужны соседние header, main, footer. В main — h2 и ul с тремя li.')
    if not exact_text(nodes, LANDMARKS):
        return issue('text', 'Сверь тексты заголовков, трёх троп и прощания с заданием.')
    return []


def strict_document(code):
    if len(code.encode('utf-8')) > 32768:
        raise ParseError
    allowed = {tag: set() for tag in ('head', 'body', 'title', 'header', 'main', 'footer',
                                      'h1', 'h2', 'p', 'ul', 'li', 'div')}
    allowed.update(html={'lang'}, meta={'charset'}, a={'href'}, img={'src', 'alt'})
    stack, count, doctype, started, closed = [], 0, False, False, False
    for token in HTMLTokenizer(code):
        kind = token['type']
        if kind == tokenTypes['Doctype']:
            if (doctype or started or token['name'] != 'html' or not token['correct']
                    or token['publicId'] is not None or token['systemId'] is not None):
                raise ParseError
            doctype = True
        elif kind == tokenTypes['StartTag']:
            tag = token['name']
            count += 1
            if (not doctype or closed or tag not in allowed or set(token['data']) - allowed[tag]
                    or count > 128 or len(stack) >= 8 or (not stack and (started or tag != 'html'))
                    or (token['selfClosing'] and tag not in {'meta', 'img'})):
                raise ParseError
            started = True
            if tag not in {'meta', 'img'}:
                stack.append(tag)
        elif kind == tokenTypes['EndTag']:
            if not stack or stack.pop() != token['name'] or token['data'] or token['selfClosing']:
                raise ParseError
            if not stack:
                closed = True
        elif kind in (tokenTypes['Characters'], tokenTypes['SpaceCharacters']):
            if not stack and token['data'].strip():
                raise ParseError
        elif kind != tokenTypes['Comment']:
            raise ParseError
    if stack or not closed or not doctype:
        raise ParseError
    return HTMLParser(tree=getTreeBuilder('dom'), strict=True).parse(code, scripting=False)


def check_document(code):
    try:
        root = strict_document(code).documentElement
    except (ParseError, UnicodeError, RecursionError):
        return issue('syntax', 'Нужен полный HTML5-документ с явными закрытиями и только разрешёнными элементами/атрибутами.')
    if root.getAttribute('lang') != 'ru' or not element_sequence(children(root), ('head', 'body')):
        return issue('document', 'Сохрани html lang="ru", head и body в этом порядке.')
    head, body = children(root)
    if not shape(children(head), [('meta', ''), ('title', 'База исследователя')]):
        return issue('document', 'В head нужны только meta charset и title.')
    meta, title = children(head)
    if meta.getAttribute('charset').lower() != 'utf-8' or text(title) != 'База исследователя':
        return issue('document', 'Сохрани charset="utf-8" и title «База исследователя».')
    nodes = children(body)
    if not shape(nodes, BODY):
        # Distinguish an incorrect card from an incorrect overall page structure.
        mains = [node for node in nodes if getattr(node, 'tagName', None) == 'main']
        if len(mains) == 1 and element_sequence(children(mains[0]), ('h2', 'p', 'ul', 'div', 'a', 'img')):
            if not shape([children(mains[0])[3]], [CARD]):
                return issue('grouping', 'Восстанови карточку div: h2, p, p из HTML-05.')
        return issue('landmarks', 'Сверь области header/main/footer и порядок всех блоков из задания.')
    if not exact_text(nodes, BODY):
        return issue('text', 'Сверь все строки, список снаряжения и карточку с заданием.')
    link, image = children(nodes[1])[-2:]
    if link.getAttribute('href') != LINK_HREF:
        return issue('link', 'У ссылки нужен href="/worlds/html".')
    if image.getAttribute('src') != MAP_SRC:
        return issue('image', 'Используй выданную локальную карту HTML-04.')
    if normalize(image.getAttribute('alt')) != MAP_ALT:
        return issue('alt', 'Сохрани осмысленное описание карты из HTML-04.')
    return []

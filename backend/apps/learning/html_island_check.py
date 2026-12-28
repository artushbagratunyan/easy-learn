"""Scoped HTML Island checks. Markup is parsed as bounded data, never fetched/executed."""
import unicodedata

from html5lib import HTMLParser, getTreeBuilder
from html5lib._tokenizer import HTMLTokenizer
from html5lib.constants import tokenTypes
from html5lib.html5parser import ParseError

from .html_check import children, element_sequence, issue, text_only

MAP_SRC = '/learning-assets/html-04/island-map-v1.svg'
MAP_ALT = 'Карта острова: тропа от берега к маяку.'
LINK_HREF = '/worlds/html'
LINK_TEXT = 'Открыть HTML Island'


def normalize(value):
    return ' '.join(unicodedata.normalize('NFC', value).split())


def text(node):
    return normalize(''.join(child.data for child in node.childNodes if child.nodeType == child.TEXT_NODE))


def media_fragment(code):
    if len(code.encode('utf-8')) > 32768:
        raise ParseError
    allowed = {'h1': set(), 'p': set(), 'a': {'href'}, 'img': {'src', 'alt'}}
    stack, count = [], 0
    for token in HTMLTokenizer(code):
        kind = token['type']
        if kind == tokenTypes['StartTag']:
            count += 1
            name = token['name']
            if (name not in allowed or set(token['data']) - allowed[name]
                    or count > 128 or len(stack) >= 4
                    or (token['selfClosing'] and name != 'img')):
                raise ParseError
            if name != 'img':
                stack.append(name)
        elif kind == tokenTypes['EndTag']:
            if (not stack or stack.pop() != token['name']
                    or token['data'] or token['selfClosing']):
                raise ParseError
        elif kind not in (tokenTypes['Characters'], tokenTypes['SpaceCharacters'], tokenTypes['Comment']):
            # Includes duplicate-attribute/entity/tokenizer errors and all doctypes.
            raise ParseError
    if stack:
        raise ParseError
    return HTMLParser(tree=getTreeBuilder('dom'), strict=True).parseFragment(code, scripting=False)


def check_media_links(code):
    try:
        nodes = children(media_fragment(code))
    except (ParseError, UnicodeError, RecursionError):
        return issue('syntax', 'Проверь три элемента h1, a и img, их атрибуты и закрытия. У img нет закрывающего тега.')
    if not element_sequence(nodes, ('h1', 'a', 'img')):
        return issue('link', 'После заголовка нужны ссылка a и одна картинка img вместо двух абзацев.')
    heading, link, image = nodes
    if not text_only(heading) or not text_only(link) or children(image):
        return issue('syntax', 'В заголовке и ссылке оставь только текст; вложенные элементы не нужны.')
    if text(heading) != 'Путеводитель':
        return issue('heading', 'Сохрани главный заголовок «Путеводитель».')
    if link.getAttribute('href') != LINK_HREF or text(link) != LINK_TEXT:
        return issue('link', 'У ссылки нужны href="/worlds/html" и текст «Открыть HTML Island».')
    if image.getAttribute('src') != MAP_SRC:
        return issue('image', 'Используй выданный путь /learning-assets/html-04/island-map-v1.svg.')
    if normalize(image.getAttribute('alt')) != MAP_ALT:
        return issue('alt', 'Опиши карту: «Карта острова: тропа от берега к маяку.».')
    return []

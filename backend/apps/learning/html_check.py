"""Bounded HTML5 fragment parsing. Submitted markup is data, never executed."""
from xml.dom import Node

from html5lib import HTMLParser, getTreeBuilder
from html5lib.html5parser import ParseError


def fragment_tree_builder(allowed_elements):
    class FragmentTreeBuilder(getTreeBuilder("dom")):
        def __init__(self, *args, **kwargs):
            self.element_count = 0
            super().__init__(*args, **kwargs)

        def insertElementNormal(self, token):
            self.element_count += 1
            # html is the parser's synthetic fragment root, never learner input.
            if (token["name"] not in allowed_elements | {"html"}
                    or token.get("data") or len(self.openElements) >= 5
                    or self.element_count > 128):
                raise ParseError
            return super().insertElementNormal(token)
    return FragmentTreeBuilder


def children(node):
    return [child for child in node.childNodes
            if child.nodeType != Node.COMMENT_NODE
            and not (child.nodeType == Node.TEXT_NODE and not child.data.strip())]


def issue(criterion, message):
    return [{"criterion": criterion, "message": message}]


def check_first_words(code):
    if not code.strip():
        return issue("empty", "Напиши HTML-код: начни с заготовки и замени тег контейнера на тег абзаца.")
    parser = HTMLParser(tree=fragment_tree_builder({"p", "div"}), strict=True)
    try:
        fragment = parser.parseFragment(code, scripting=False)
    except ParseError:
        return issue("syntax", "Проверь разметку: нужны парные теги без атрибутов и правильная вложенность.")
    nodes = children(fragment)
    if len(nodes) != 1 or nodes[0].nodeType != Node.ELEMENT_NODE:
        return issue("paragraph", "Оставь один абзац с приветствием, без других элементов рядом.")
    paragraph = nodes[0]
    if paragraph.tagName != "p":
        return issue("paragraph", "Для абзаца нужен тег p. Замени открывающий и закрывающий div.")
    # HTML5 permits an omitted p end tag. This exercise teaches both tags.
    if len(parser.tree.openElements) != 1:
        return issue("syntax", "Закрой абзац тегом </p>: у текста должны быть открывающий и закрывающий теги.")
    if any(child.nodeType not in (Node.TEXT_NODE, Node.COMMENT_NODE) for child in paragraph.childNodes):
        return issue("paragraph", "Внутри абзаца оставь только текст приветствия.")
    text = "".join(child.data for child in paragraph.childNodes if child.nodeType == Node.TEXT_NODE)
    if " ".join(text.split()) != "Добро пожаловать на остров!":
        return issue("text", "Сохрани текст «Добро пожаловать на остров!» — сейчас меняются только теги.")
    return []

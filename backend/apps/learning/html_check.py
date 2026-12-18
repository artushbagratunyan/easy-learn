"""Bounded HTML5 fragment parsing. Submitted markup is data, never executed."""
from xml.dom import Node

from html5lib import HTMLParser, getTreeBuilder
from html5lib._tokenizer import HTMLTokenizer
from html5lib.constants import tokenTypes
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


def explicit_fragment(code, allowed):
    """Reject optional end tags and implicit HTML5 repairs before inspecting DOM."""
    stack = []
    count = 0
    for token in HTMLTokenizer(code):
        kind = token["type"]
        if kind == tokenTypes["StartTag"]:
            count += 1
            if (token["name"] not in allowed or token["data"] or token["selfClosing"]
                    or count > 128 or len(stack) >= 4):
                raise ParseError
            stack.append(token["name"])
        elif kind == tokenTypes["EndTag"]:
            if not stack or stack.pop() != token["name"] or token["data"] or token["selfClosing"]:
                raise ParseError
        elif kind not in (tokenTypes["Characters"], tokenTypes["SpaceCharacters"], tokenTypes["Comment"]):
            raise ParseError
    if stack:
        raise ParseError
    return HTMLParser(tree=fragment_tree_builder(allowed), strict=True).parseFragment(code, scripting=False)


def element_sequence(nodes, tags):
    return len(nodes) == len(tags) and all(
        node.nodeType == Node.ELEMENT_NODE and node.tagName == tag for node, tag in zip(nodes, tags)
    )


def text_only(node):
    return all(child.nodeType in (Node.TEXT_NODE, Node.COMMENT_NODE) for child in node.childNodes)


def normalized_text(node):
    return " ".join("".join(child.data for child in node.childNodes if child.nodeType == Node.TEXT_NODE).split())


def syntax_issue():
    return issue("syntax", "Оставь только элементы задания без атрибутов и проверь закрывающие теги.")


def check_headings(code):
    try:
        nodes = children(explicit_fragment(code, {"h1", "h2", "p"}))
    except ParseError:
        return syntax_issue()
    if not element_sequence(nodes, ("h1", "h2", "p")) or not all(map(text_only, nodes)):
        return issue("headings", "Расположи три элемента рядом: h1, h2, p. Закрой каждый своим тегом.")
    if list(map(normalized_text, nodes)) != ["HTML Island", "Первый маршрут", "Здесь начинается путешествие."]:
        return issue("text", "Сверь тексты и порядок строк с заданием.")
    return []


def check_lists(code):
    try:
        nodes = children(explicit_fragment(code, {"h1", "h2", "p", "ul", "ol", "li"}))
    except ParseError:
        return syntax_issue()
    if not element_sequence(nodes, ("h1", "ul", "h2", "ol")):
        return issue("lists", "Предметы собери в ul, последовательность действий — в ol.")
    heading, unordered, subheading, ordered = nodes
    items = [children(unordered), children(ordered)]
    if not all(element_sequence(group, ("li", "li")) for group in items):
        return issue("lists", "Каждый список должен содержать ровно два пункта li.")
    text_nodes = [heading, *items[0], subheading, *items[1]]
    if not all(map(text_only, text_nodes)):
        return syntax_issue()
    if list(map(normalized_text, text_nodes)) != ["Снаряжение", "Карта", "Фонарь", "Перед выходом", "Проверь рюкзак", "Открой карту"]:
        return issue("text", "Сверь тексты и порядок строк с заданием.")
    return []

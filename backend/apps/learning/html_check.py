from xml.dom import Node

from html5lib import HTMLParser, getTreeBuilder
from html5lib.html5parser import ParseError

ELEMENTS = {"html", "head", "meta", "title", "body", "header", "main", "h1", "h2", "ul", "li"}
ATTRIBUTES = {"html": {"lang": "ru"}, "meta": {"charset": "utf-8"}}


class MissionTreeBuilder(getTreeBuilder("dom")):
    def insertElementNormal(self, token):
        if token["name"] not in ELEMENTS or len(self.openElements) >= 5:
            raise ParseError
        return super().insertElementNormal(token)


def children(node):
    return [
        child for child in node.childNodes
        if child.nodeType != Node.COMMENT_NODE
        and not (child.nodeType == Node.TEXT_NODE and not child.data.strip())
    ]


def valid_elements(node):
    if node.nodeType != Node.ELEMENT_NODE or node.tagName not in ELEMENTS:
        return False
    if dict(node.attributes.items()) != ATTRIBUTES.get(node.tagName, {}):
        return False
    return all(child.nodeType == Node.TEXT_NODE or valid_elements(child) for child in children(node))


def elements(node, *names):
    nodes = children(node)
    if tuple(getattr(child, "tagName", None) for child in nodes) == names:
        return nodes
    return None


def has_text(node, expected):
    parts = []
    for child in node.childNodes:
        if child.nodeType == Node.TEXT_NODE:
            parts.append(child.data)
        elif child.nodeType != Node.COMMENT_NODE:
            return False
    text = "".join(parts)
    return " ".join(text.split()) == expected


def check_html_01(code):
    document_feedback = {
        "criterion": "document",
        "message": "Проверь разметку и сохрани структуру из заготовки.",
    }
    try:
        document = HTMLParser(tree=MissionTreeBuilder, strict=True).parse(code, scripting=False)
    except ParseError:
        return [document_feedback]

    doctype = next((node for node in document.childNodes if node.nodeType == Node.DOCUMENT_TYPE_NODE), None)
    root = document.documentElement
    if not doctype or doctype.name != "html" or doctype.publicId is not None or doctype.systemId is not None:
        return [document_feedback]
    if root is None or not valid_elements(root):
        return [document_feedback]
    structure = elements(root, "head", "body")
    if structure is None:
        return [document_feedback]
    head, body = structure
    head_children = elements(head, "meta", "title")
    if head_children is None or not has_text(head_children[1], "Маяк острова"):
        return [document_feedback]

    body_children = children(body)
    if not body_children or getattr(body_children[0], "tagName", None) != "header" or not check_header(body_children[0]):
        return [{
            "criterion": "header",
            "message": "Сначала поставь header и закрой его. Внутри добавь h1 с названием маяка.",
        }]
    if len(body_children) == 1:
        return [{"criterion": "main", "message": "Добавь основную область main."}]
    if tuple(getattr(child, "tagName", None) for child in body_children) != ("header", "main"):
        return [document_feedback]
    main_issue = check_main(body_children[1])
    if main_issue == "main":
        return [{
            "criterion": "main",
            "message": "Основное содержание пока не выделено. Помести заголовок «Выбери тропу» и список внутрь main.",
        }]
    if main_issue == "list":
        return [{
            "criterion": "list",
            "message": "В списке должны быть три отдельные тропы: лесная, береговая и горная — именно в таком порядке. Создай три li внутри ul.",
        }]
    return []


def check_header(header):
    heading = elements(header, "h1")
    return heading is not None and has_text(heading[0], "Маяк острова")


def check_main(main):
    structure = elements(main, "h2", "ul")
    if structure is None or not has_text(structure[0], "Выбери тропу"):
        return "main"
    items = elements(structure[1], "li", "li", "li")
    if items is None or not all(
        has_text(item, name)
        for item, name in zip(items, ("Лесная тропа", "Береговая тропа", "Горная тропа"))
    ):
        return "list"
    return None

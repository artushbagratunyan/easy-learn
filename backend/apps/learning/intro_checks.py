"""Small first-lesson grammars. Learner code is parsed as data, never executed."""
import ast
import re


def issue(criterion, message):
    return [{"criterion": criterion, "message": message}]


def check_css_portal(code):
    match = re.fullmatch(r'\s*\.portal\s*\{([^{}]*)\}\s*', code)
    if not match:
        return issue('syntax', 'Оставь одно правило .portal { ... }. Свойства записываются внутри фигурных скобок.')
    values = {}
    for declaration in match[1].split(';'):
        if not declaration.strip():
            continue
        pair = declaration.split(':')
        if len(pair) != 2:
            return issue('syntax', 'Запиши каждое свойство как имя: значение;')
        key, value = (part.strip().lower() for part in pair)
        if key not in ('background', 'background-color', 'border-radius'):
            return issue('syntax', 'В этой первой миссии нужны только background и border-radius.')
        if key in ('background', 'background-color'):
            key = 'background'
            if not (re.fullmatch(r'#[0-9a-f]{6}', value) or re.fullmatch(r'rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)', value)):
                return issue('color', 'Используй шестизначный HEX-цвет, например #8b5cf6, или rgb(139, 92, 246).')
        elif not re.fullmatch(r'\d{1,2}px', value):
            return issue('radius', 'Укажи скругление в пикселях, например 16px.')
        values[key] = value
    if re.sub(r'\s+', '', values.get('background', '')) not in ('#8b5cf6', 'rgb(139,92,246)'):
        return issue('color', 'Сделай фон фиолетовым: background: #8b5cf6;')
    if values.get('border-radius') != '16px':
        return issue('radius', 'Скругли углы: border-radius: 16px;')
    return []


def check_js_greeting(code):
    match = re.fullmatch(r"""\s*console\s*\.\s*log\s*\(\s*(['"])([^\\\r\n]*?)\1\s*\)\s*;?\s*""", code)
    if not match:
        return issue('syntax', 'Нужна одна команда console.log("текст"); с обычными кавычками. В этой миссии не используются другие команды и выражения.')
    if match[2] != 'Привет, JavaScript!':
        return issue('text', 'Выведи точно: Привет, JavaScript! Проверь пробел, запятую и восклицательный знак.')
    return []


def check_python_greeting(code):
    try:
        tree = ast.parse(code)
    except (SyntaxError, ValueError, RecursionError, MemoryError):
        return issue('syntax', 'Проверь скобки и кавычки: print("текст").')
    if len(tree.body) != 1 or not isinstance(tree.body[0], ast.Expr):
        return issue('syntax', 'В этой миссии нужна одна команда print со строкой в кавычках.')
    call = tree.body[0].value
    if not (isinstance(call, ast.Call) and isinstance(call.func, ast.Name)
            and call.func.id == 'print' and len(call.args) == 1 and not call.keywords
            and isinstance(call.args[0], ast.Constant) and type(call.args[0].value) is str):
        return issue('syntax', 'Напиши print("текст"). В этой первой миссии аргумент — только строка, без вычислений и других вызовов.')
    if call.args[0].value != 'Привет, Python!':
        return issue('text', 'Выведи точно: Привет, Python! Сохрани регистр, запятую и восклицательный знак.')
    return []

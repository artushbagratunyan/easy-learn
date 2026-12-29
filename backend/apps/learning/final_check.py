"""Approved composition of four existing rubrics; no new execution capability."""
import json
from time import perf_counter

from .html_completion_check import check_document
from .css_check import check_css_mission
from .js_check import check_js_mission
from .python_check import check_python_mission

PARTS = ('html', 'css', 'javascript', 'python')


def unique_parts(pairs):
    data = dict(pairs)
    if len(data) != len(pairs):
        raise ValueError
    return data


def issue(criterion, message):
    return [{'criterion': criterion, 'message': message}]


def check_final(code):
    started = perf_counter()
    try:
        if not isinstance(code, str) or len(code.encode('utf-8')) > 32768:
            return issue('limit', 'Общий пакет превышает 32768 UTF-8 байт.')
        parts = json.loads(code, object_pairs_hook=unique_parts)
        if (not isinstance(parts, dict) or set(parts) != set(PARTS)
                or any(not isinstance(v, str) or not v.strip() for v in parts.values())):
            raise ValueError
        if any(len(parts[p].encode('utf-8')) > 8192 for p in ('javascript', 'python')):
            return issue('limit', 'JavaScript и Python ограничены 8192 UTF-8 байтами каждый.')
    except (ValueError, UnicodeError, RecursionError):
        return issue('envelope', 'Нужны ровно четыре непустых исходника: HTML, CSS, JavaScript и Python.')
    feedback = []
    checks = (check_document, lambda s: check_css_mission('css-07', s),
              lambda s: check_js_mission('javascript-07', s),
              lambda s: check_python_mission('python-07', s))
    for name, check in zip(PARTS, checks):
        if perf_counter() - started >= .5:
            return issue('limit', 'Превышен общий бюджет проверки 500 мс.')
        result = check(parts[name])
        if result:
            first = result[0]
            feedback.append({'criterion': f'{name}.{first["criterion"]}',
                             'message': f'{name.upper()}: {first["message"]}'})
    if perf_counter() - started >= .5:
        return issue('limit', 'Превышен общий бюджет проверки 500 мс.')
    return feedback

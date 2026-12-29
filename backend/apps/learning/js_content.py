"""Approved content, loaded only for known ID/version pairs."""
from functools import lru_cache
import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import CommandError
from .registry import PREREQUISITES

JS_IDS = tuple(f'javascript-0{i}' for i in range(2, 8))


@lru_cache(maxsize=6)
def js_packet(identifier):
    if identifier not in JS_IDS:
        raise CommandError('Unsupported JavaScript profile.')
    try:
        p = json.loads((Path(settings.BASE_DIR).parent / f'docs/learning/final-05/{identifier}-v1.json').read_text('utf-8'))
        m = p['mission']
        if (m['id'], m['track'], m['lesson'], m['order'], m['content_version'], m['check_type'], m['prerequisites']) != (
                identifier, 'javascript', 'javascript-foundations', int(identifier[-1]), 1, 'js_bounded', list(PREREQUISITES[identifier])):
            raise ValueError
        return p
    except (OSError, ValueError, KeyError, TypeError):
        raise CommandError('Approved JavaScript packet is missing or invalid.') from None


def js_packets():
    return [js_packet(x) for x in JS_IDS]


def complete_js_lesson(first):
    return '\n\n'.join([first, *[p['lessonContent'] for p in js_packets()]])

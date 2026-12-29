"""Approved public-repository content, not secret grading material."""
from functools import lru_cache
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import CommandError

from .registry import PREREQUISITES

CSS_IDS = tuple(f'css-0{n}' for n in range(2, 8))


@lru_cache(maxsize=6)
def css_packet(identifier):
    if identifier not in CSS_IDS:
        raise CommandError('Unsupported CSS profile.')
    try:
        packet = json.loads((Path(settings.BASE_DIR).parent / f'docs/learning/final-04/{identifier}-v1.json').read_text('utf-8'))
        m = packet['mission']
        if (m['id'], m['track'], m['lesson'], m['order'], m['content_version'], m['check_type'], m['prerequisites']) != (
                identifier, 'css', 'css-foundations', int(identifier[-1]), 1, 'css_structure', list(PREREQUISITES[identifier])):
            raise ValueError
    except (OSError, ValueError, KeyError, TypeError):
        raise CommandError('Approved CSS content is missing or invalid.') from None
    return packet


def css_packets():
    return [css_packet(identifier) for identifier in CSS_IDS]


def complete_css_lesson(first):
    return '\n\n'.join([first, *[p['lessonContent'] for p in css_packets()]])

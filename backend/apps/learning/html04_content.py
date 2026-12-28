"""Approved HTML-04 payload and exact lesson prefixes; no implicit publication."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import CommandError

from .wave31_content import approved_payloads, extended_lesson


def approved_html04():
    try:
        payload = json.loads((Path(settings.BASE_DIR).parent / 'docs/learning/final-03/html-04-v1.json').read_text('utf-8'))
        mission = payload['mission']
        if (mission['id'], mission['track'], mission['lesson'], mission['content_version'],
                mission['check_type'], mission['order'], mission['prerequisites']) != (
                'html-04', 'html', 'html-foundations', 1, 'html_structure', 4, ['html-03']):
            raise ValueError
        if not isinstance(payload['lessonContent'], str) or not payload['lessonContent'].strip():
            raise ValueError
    except (OSError, ValueError, KeyError, TypeError):
        raise CommandError('Approved HTML-04 payload is missing or invalid.') from None
    return payload


def complete_html04_lesson(first_chapter):
    return extended_lesson(first_chapter, [*approved_payloads(), approved_html04()])

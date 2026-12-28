"""Owner-approved FINAL-03 completion payloads; no implicit publication."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import CommandError

from .html04_content import approved_html04
from .registry import PREREQUISITES
from .wave31_content import approved_payloads, extended_lesson


def completion_payloads():
    result = []
    try:
        for number in (5, 6, 7):
            identifier = f'html-0{number}'
            payload = json.loads((Path(settings.BASE_DIR).parent / f'docs/learning/final-03/{identifier}-v1.json').read_text('utf-8'))
            mission = payload['mission']
            if (mission['id'], mission['track'], mission['lesson'], mission['order'],
                    mission['content_version'], mission['check_type'], mission['prerequisites']) != (
                    identifier, 'html', 'html-foundations', number, 1, 'html_structure', list(PREREQUISITES[identifier])):
                raise ValueError
            if not isinstance(payload['lessonContent'], str) or not payload['lessonContent'].strip():
                raise ValueError
            result.append(payload)
    except (OSError, ValueError, KeyError, TypeError):
        raise CommandError('Approved HTML completion payload is missing or invalid.') from None
    return result


def complete_html_lesson(first):
    return extended_lesson(first, [*approved_payloads(), approved_html04(), *completion_payloads()])

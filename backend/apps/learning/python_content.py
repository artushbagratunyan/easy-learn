"""Known approved Python packets. No publication or execution on import."""
from functools import lru_cache
import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import CommandError
from .registry import PREREQUISITES

PYTHON_IDS=tuple(f'python-0{i}' for i in range(2,8))


@lru_cache(maxsize=6)
def python_packet(identifier):
    if identifier not in PYTHON_IDS:raise CommandError('Unknown Python profile.')
    try:
        packet=json.loads((Path(settings.BASE_DIR).parent/f'docs/learning/final-06/{identifier}-v1.json').read_text('utf-8'))
        m=packet['mission']
        if (m['id'],m['track'],m['lesson'],m['content_version'],m['check_type'],m['prerequisites'])!=(identifier,'python','python-foundations',1,'python_bounded',list(PREREQUISITES[identifier])):
            raise ValueError
        if packet['approved_contract']!='a6d5d6af9d106d3846f04f9e670bc4ea7c345e58':raise ValueError
        return packet
    except (OSError,ValueError,KeyError,TypeError):
        raise CommandError('Approved Python packet missing or invalid.') from None


def python_packets():return [python_packet(identifier) for identifier in PYTHON_IDS]


def complete_python_lesson(first):return '\n\n'.join([first,*[p['lessonContent'] for p in python_packets()]])

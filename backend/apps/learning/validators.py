"""Explicit trusted registrations; DB check_type never imports or executes code."""
from dataclasses import dataclass
from typing import Callable
from functools import partial

from .intro_checks import check_css_portal, check_js_greeting, check_python_greeting
from .html_check import check_first_words, check_headings, check_lists
from .html_island_check import check_media_links
from .html_completion_check import check_card, check_landmarks, check_document
from .css_check import check_css_mission
from .js_check import check_js_mission
from .python_check import check_python_mission
from .final_check import check_final


@dataclass(frozen=True)
class MissionValidator:
    check_type: str
    validate: Callable


# Approved P-A validators. Explicit DB publication remains transactional and
# opt-in; registering code never publishes missions or changes learner progress.
PYTHON_VALIDATORS = {
    (f'python-0{n}', 1): MissionValidator('python_bounded', partial(check_python_mission, f'python-0{n}')) for n in range(2, 8)
}

VALIDATORS = {
    ('final-01', 1): MissionValidator('final_composite', check_final),
    **PYTHON_VALIDATORS,
    **{(f'javascript-0{n}', 1): MissionValidator('js_bounded', partial(check_js_mission, f'javascript-0{n}')) for n in range(2, 8)},
    **{(f'css-0{n}', 1): MissionValidator('css_structure', partial(check_css_mission, f'css-0{n}')) for n in range(2, 8)},
    ("css-01", 1): MissionValidator("css_portal", check_css_portal),
    ("javascript-01", 1): MissionValidator("js_greeting", check_js_greeting),
    ("python-01", 1): MissionValidator("python_greeting", check_python_greeting),
    ("html-01", 2): MissionValidator("html_structure", check_first_words),
    ("html-02", 1): MissionValidator("html_structure", check_headings),
    ("html-03", 1): MissionValidator("html_structure", check_lists),
    ("html-04", 1): MissionValidator("html_structure", check_media_links),
    ("html-05", 1): MissionValidator("html_structure", check_card),
    ("html-06", 1): MissionValidator("html_structure", check_landmarks),
    ("html-07", 1): MissionValidator("html_structure", check_document),
}


def get_validator(mission):
    validator = VALIDATORS.get((mission.mission_id, mission.content_version))
    return validator if validator and validator.check_type == mission.check_type else None

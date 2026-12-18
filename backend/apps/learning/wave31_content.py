"""Approved Wave 3.1 payloads, shared by publication and repeatable seeding."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import CommandError

from .registry import PREREQUISITES


def approved_payloads():
    directory = Path(settings.BASE_DIR).parent / "docs/learning/wave-3.1"
    payloads = []
    for order, mission_id in enumerate(("html-02", "html-03"), 2):
        try:
            payload = json.loads((directory / f"{mission_id}-v1.json").read_text(encoding="utf-8"))
            mission = payload["mission"]
            if (mission["id"], mission["track"], mission["lesson"], mission["content_version"], mission["order"],
                    mission["prerequisites"]) != (mission_id, "html", "html-foundations", 1, order, list(PREREQUISITES[mission_id])):
                raise ValueError
            if not isinstance(payload["lessonContent"], str) or not payload["lessonContent"].strip():
                raise ValueError
        except (OSError, ValueError, KeyError, TypeError):
            raise CommandError("Approved Wave 3.1 payload is missing or invalid.") from None
        payloads.append(payload)
    return payloads


def extended_lesson(first_chapter, payloads):
    return "\n\n".join([first_chapter, *(payload["lessonContent"] for payload in payloads)])

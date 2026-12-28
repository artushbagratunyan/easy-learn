import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...models import Challenge, Lesson, Track
from ...publication import publish_catalog
from ...wave31_content import approved_payloads, extended_lesson

TRACKS = (
    ("html", "HTML Island", "Построй первые страницы и освой язык разметки."),
    ("css", "CSS Kingdom", "Придай миру цвет, форму и движение."),
    ("javascript", "JavaScript City", "Оживи интерфейсы с помощью событий."),
    ("python", "Python Universe", "Решай задачи и исследуй данные."),
)
PUBLIC_FIELDS = (
    "title", "objective", "description", "instructions", "explanation", "starter_code", "hints",
    "expected_behavior", "check_type", "public_criteria", "order", "difficulty", "content_version",
)


def seed_record(model, key, value, defaults):
    record, created = model.objects.get_or_create(**{key: value}, defaults=defaults)
    if not created and any(getattr(record, field) != expected for field, expected in defaults.items()):
        raise CommandError(f"Existing {model.__name__} seed record differs. Review it before reseeding.")
    return record


class Command(BaseCommand):
    help = "Publish the four catalog tracks and the approved html-01 learning path."

    @transaction.atomic
    def handle(self, *args, **options):
        source = Path(settings.BASE_DIR).parent / "frontend/src/features/learning/fixtures/html-01.json"
        try:
            fixture = json.loads(source.read_text(encoding="utf-8"))
            mission = fixture["mission"]
            mission_fields = {field: mission[field] for field in PUBLIC_FIELDS}
            lesson_content = fixture["lessonContent"]
        except (OSError, ValueError, KeyError, TypeError):
            raise CommandError("The approved html-01 fixture is missing or unreadable.") from None
        if (mission.get("id"), mission.get("track"), mission.get("lesson")) != ("html-01", "html", "html-foundations"):
            raise CommandError("The approved html-01 fixture identifiers do not match.")

        tracks = {}
        for order, (slug, name, description) in enumerate(TRACKS, 1):
            tracks[slug] = seed_record(Track, "slug", slug, {
                "name": name, "description": description, "order": order,
            })
        existing = Lesson.objects.filter(slug="html-foundations").first()
        if existing and existing.content != lesson_content:
            combined = extended_lesson(lesson_content, approved_payloads())
            if existing.content == combined:
                lesson_content = existing.content
            else:
                from ...html04_content import complete_html04_lesson
                if existing.content == complete_html04_lesson(lesson_content):
                    lesson_content = existing.content
                else:
                    from ...html_completion_content import complete_html_lesson
                    if existing.content == complete_html_lesson(lesson_content):
                        lesson_content = existing.content
        lesson = seed_record(Lesson, "slug", "html-foundations", {
            "track": tracks["html"], "title": "Основы HTML", "objective": mission_fields["objective"],
            "content": lesson_content, "order": 1,
        })
        seed_record(Challenge, "mission_id", "html-01", {"lesson": lesson, **mission_fields})

        try:
            publish_catalog(tracks=tracks, lessons=[lesson.slug], missions=["html-01"])
        except ValidationError:
            raise CommandError("Catalog publication validation failed. Review the draft data.") from None
        self.stdout.write(self.style.SUCCESS("Published four tracks, html-foundations, and html-01."))

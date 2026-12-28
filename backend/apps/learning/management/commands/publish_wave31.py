import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...models import Challenge, Lesson
from ...publication import publish_catalog
from ...wave31_content import approved_payloads, extended_lesson
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = "Publish approved html-02/03 v1 on the existing html-01 v2 path."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        payloads = approved_payloads()
        first = json.loads((Path(settings.BASE_DIR).parent / "frontend/src/features/learning/fixtures/html-01.json").read_text(encoding="utf-8"))
        try:
            lesson = Lesson.objects.get(slug="html-foundations", is_published=True, track__slug="html", track__is_published=True)
            previous = Challenge.objects.get(mission_id="html-01", lesson=lesson, is_published=True)
        except (Lesson.DoesNotExist, Challenge.DoesNotExist):
            raise CommandError("Seed or upgrade the approved html-01 v2 path first.") from None
        if any(getattr(previous, field) != first["mission"][field] for field in PUBLIC_FIELDS):
            raise CommandError("Existing html-01 differs from the approved v2 baseline.")
        combined = extended_lesson(first["lessonContent"], payloads)
        if lesson.content not in (first["lessonContent"], combined):
            from ...html04_content import complete_html04_lesson
            complete = complete_html04_lesson(first['lessonContent'])
            if lesson.content != complete:
                from ...html_completion_content import complete_html_lesson
                complete = complete_html_lesson(first['lessonContent'])
                if lesson.content != complete:
                    raise CommandError("Existing lesson content differs from the approved baseline.")
            combined = complete
        for payload in payloads:
            mission = payload["mission"]
            defaults = {field: mission[field] for field in PUBLIC_FIELDS}
            record = seed_record(Challenge, "mission_id", mission["id"], {"lesson": lesson, **defaults})
            actual = set(record.prerequisites.values_list("mission_id", flat=True))
            if record.validation_rules != {} or record.related_tracks.exists() or (actual and actual != set(mission["prerequisites"])):
                raise CommandError("Existing Wave 3.1 mission relationships or rules differ.")
            if record.is_published and actual != set(mission["prerequisites"]):
                raise CommandError("Published Wave 3.1 mission has missing prerequisites.")
            record.prerequisites.add(previous)
            previous = record
        lesson.content = combined
        try:
            lesson.full_clean()
            lesson.save(update_fields=["content"])
            publish_catalog(missions=["html-02", "html-03"])
        except ValidationError:
            raise CommandError("Wave 3.1 publication validation failed; no changes committed.") from None
        if options["dry_run"]:
            transaction.set_rollback(True)
        self.stdout.write("Wave 3.1 publication validated (dry-run)." if options["dry_run"] else "Published html-02/v1 and html-03/v1.")

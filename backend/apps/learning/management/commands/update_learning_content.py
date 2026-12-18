"""Reviewed, one-way html-01 v1 -> v2 upgrade; never a force reseed."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...models import Challenge, Lesson
from ...publication import publish_catalog
from .seed_learning_catalog import PUBLIC_FIELDS


class Command(BaseCommand):
    help = "Upgrade the unmodified html-01 v1 path to v2; back up the DB first."

    def add_arguments(self, parser):
        parser.add_argument("--from-version", type=int, required=True, choices=[1])
        parser.add_argument("--dry-run", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        base = Path(settings.BASE_DIR)
        old = json.loads((base / "apps/learning/catalog_revisions/html-01-v1.json").read_text(encoding="utf-8"))
        new = json.loads((base.parent / "frontend/src/features/learning/fixtures/html-01.json").read_text(encoding="utf-8"))
        try:
            mission = Challenge.objects.select_for_update().get(mission_id="html-01")
            lesson = Lesson.objects.select_for_update().get(slug="html-foundations")
        except (Challenge.DoesNotExist, Lesson.DoesNotExist):
            raise CommandError("Existing v1 learning path required; use seed for an empty DB.") from None
        expected = {field: old["mission"].get(field, 1) for field in PUBLIC_FIELDS}
        if (mission.content_version != options["from_version"]
                or not mission.is_published or not lesson.is_published or not lesson.track.is_published
                or any(getattr(mission, field) != value for field, value in expected.items())
                or mission.lesson_id != lesson.pk or lesson.track.slug != "html"
                or mission.prerequisites.exists() or mission.related_tracks.exists()
                or mission.validation_rules != {}
                or lesson.title != "Основы HTML" or lesson.order != 1
                or lesson.objective != old["mission"]["objective"]
                or lesson.content != old["lessonContent"]):
            raise CommandError("Content differs from the reviewed v1 baseline. No records changed.")
        # No progress tables exist in Wave 3.0. Future upgrades must explicitly
        # preserve attempts/completions under their original content_version.
        for field in PUBLIC_FIELDS:
            setattr(mission, field, new["mission"][field])
        lesson.objective = new["mission"]["objective"]
        lesson.content = new["lessonContent"]
        lesson.full_clean()
        mission.full_clean()
        lesson.save(update_fields=["objective", "content"])
        mission.save(update_fields=PUBLIC_FIELDS)
        publish_catalog(missions=["html-01"])
        if options["dry_run"]:
            transaction.set_rollback(True)
            self.stdout.write("PASS dry-run: html-01 v1 -> v2; rolled back all writes.")
        else:
            self.stdout.write("Updated html-01 v1 -> v2; existing IDs and unrelated data preserved.")

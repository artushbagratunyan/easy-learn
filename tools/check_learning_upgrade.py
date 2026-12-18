"""Exercise the real v1 schema/content upgrade exclusively in a temporary DB."""
import json
import os
from pathlib import Path
import secrets
import sys
import tempfile


def main():
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix="easy-learn-upgrade-") as temp:
        os.environ.update(DJANGO_SETTINGS_MODULE="config.settings", DJANGO_DEBUG="1",
                          DJANGO_DB_PATH=str(Path(temp) / "upgrade.sqlite3"),
                          DJANGO_SECRET_KEY=secrets.token_urlsafe(64), DJANGO_SECRET_KEY_FALLBACKS="[]")
        sys.path.insert(0, str(root / "backend"))
        import django
        django.setup()
        from django.core.management import call_command
        from django.db import connection
        from django.db.migrations.executor import MigrationExecutor
        from apps.learning.management.commands.seed_learning_catalog import PUBLIC_FIELDS, TRACKS

        old_target = [("learning", "0002_check_rate_window")]
        executor = MigrationExecutor(connection)
        executor.migrate(old_target)
        old_apps = executor.loader.project_state(old_target).apps
        Track = old_apps.get_model("learning", "Track")
        Lesson = old_apps.get_model("learning", "Lesson")
        Challenge = old_apps.get_model("learning", "Challenge")
        tracks = {}
        for order, (slug, name, description) in enumerate(TRACKS, 1):
            tracks[slug] = Track.objects.create(slug=slug, name=name, description=description,
                                                order=order, is_published=True)
        source = json.loads((root / "backend/apps/learning/catalog_revisions/html-01-v1.json").read_text("utf-8"))
        lesson = Lesson.objects.create(slug="html-foundations", track=tracks["html"], title="Основы HTML",
                                        objective=source["mission"]["objective"], content=source["lessonContent"],
                                        order=1, is_published=True)
        fields = {field: source["mission"][field] for field in PUBLIC_FIELDS if field != "content_version"}
        mission = Challenge.objects.create(mission_id="html-01", lesson=lesson, is_published=True, **fields)
        original_pk = mission.pk
        call_command("migrate", interactive=False, verbosity=0)
        from apps.learning.models import Challenge as CurrentChallenge
        from apps.learning.models import Track as CurrentTrack
        assert CurrentChallenge.objects.get(pk=original_pk).content_version == 1
        call_command("update_learning_content", from_version=1, dry_run=True)
        assert CurrentChallenge.objects.get(pk=original_pk).content_version == 1
        call_command("update_learning_content", from_version=1)
        call_command("seed_learning_catalog")
        call_command("seed_learning_catalog")
        updated = CurrentChallenge.objects.get(pk=original_pk)
        assert updated.content_version == 2 and updated.lesson_id == lesson.pk
        assert CurrentChallenge.objects.count() == 1 and CurrentTrack.objects.count() == 4
        call_command("publish_wave31", dry_run=True)
        assert CurrentChallenge.objects.count() == 1
        call_command("publish_wave31")
        call_command("publish_wave31")
        call_command("seed_learning_catalog")
        assert CurrentChallenge.objects.count() == 3
        assert CurrentChallenge.objects.get(mission_id="html-01").pk == original_pk
        call_command("purge_progress")
        connection.close()
        print("PASS disposable v1 schema -> migrations 0003/0004 -> v2 upgrade -> Wave 3.1 dry-run and publication twice; IDs preserved.")


if __name__ == "__main__":
    main()

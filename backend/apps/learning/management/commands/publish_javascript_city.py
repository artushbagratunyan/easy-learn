from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
import json
from pathlib import Path
from django.conf import settings
from ...js_content import js_packets, complete_js_lesson
from ...models import Challenge, Lesson
from ...publication import publish_catalog
from ...registry import PREREQUISITES
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = 'Atomically publish approved J-A JavaScript02–07/v1; preserve JS01 and all progress.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        first = json.loads((Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/intro-missions.json').read_text('utf-8'))[1]
        m = first['mission']
        try:
            lesson = Lesson.objects.get(slug=m['lesson'], is_published=True, track__slug='javascript', track__is_published=True)
            baseline = Challenge.objects.get(mission_id='javascript-01', lesson=lesson, is_published=True)
        except (Challenge.DoesNotExist, Lesson.DoesNotExist):
            raise CommandError('Publish approved JavaScript01 first.') from None
        if (any(getattr(baseline, f) != m[f] for f in PUBLIC_FIELDS) or baseline.validation_rules != {}
                or baseline.related_tracks.exists() or set(baseline.prerequisites.values_list('mission_id', flat=True)) != set(PREREQUISITES['javascript-01'])):
            raise CommandError('JavaScript01 baseline drift; no writes committed.')
        complete = complete_js_lesson(first['lessonContent'])
        if (lesson.title != first['lessonTitle'] or lesson.objective != m['objective'] or lesson.order != 1
                or lesson.content not in (first['lessonContent'], complete)):
            raise CommandError('JavaScript lesson drift; no writes committed.')
        for p in js_packets():
            m = p['mission']
            record = seed_record(Challenge, 'mission_id', m['id'], {'lesson': lesson, **{f: m[f] for f in PUBLIC_FIELDS}})
            expected = set(m['prerequisites'])
            actual = set(record.prerequisites.values_list('mission_id', flat=True))
            if (record.validation_rules != {} or record.related_tracks.exists() or actual and actual != expected
                    or record.is_published and actual != expected):
                raise CommandError('JavaScript relationships/rules drift; no writes committed.')
            prerequisites = Challenge.objects.filter(mission_id__in=expected)
            if set(prerequisites.values_list('mission_id', flat=True)) != expected:
                raise CommandError('Publish all approved JavaScript prerequisites first.')
            record.prerequisites.add(*prerequisites)
        try:
            lesson.content = complete
            lesson.full_clean()
            lesson.save(update_fields=['content'])
            publish_catalog(missions=[p['mission']['id'] for p in js_packets()])
        except ValidationError:
            raise CommandError('JavaScript publication validation failed; no writes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write('JavaScript City validated (dry-run).' if options['dry_run'] else 'Published JavaScript City 7/7.')

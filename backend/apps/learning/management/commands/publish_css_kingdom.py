import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...css_content import css_packets, complete_css_lesson
from ...models import Challenge, Lesson
from ...publication import publish_catalog
from ...registry import PREREQUISITES
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = 'Atomically publish approved CSS-02–07/v1, preserving CSS-01 and progress.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        first = json.loads((Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/intro-missions.json').read_text('utf-8'))[0]
        m = first['mission']
        try:
            lesson = Lesson.objects.get(slug='css-foundations', is_published=True, track__slug='css', track__is_published=True)
            baseline = Challenge.objects.get(mission_id='css-01', lesson=lesson, is_published=True)
        except (Lesson.DoesNotExist, Challenge.DoesNotExist):
            raise CommandError('Publish the approved CSS-01 path first.') from None
        if (any(getattr(baseline, field) != m[field] for field in PUBLIC_FIELDS) or baseline.validation_rules != {}
                or baseline.related_tracks.exists() or set(baseline.prerequisites.values_list('mission_id', flat=True)) != set(PREREQUISITES['css-01'])):
            raise CommandError('CSS-01 differs from the approved baseline; no changes committed.')
        complete = complete_css_lesson(first['lessonContent'])
        if (lesson.title != first['lessonTitle'] or lesson.objective != m['objective'] or lesson.order != 1
                or lesson.content not in (first['lessonContent'], complete)):
            raise CommandError('CSS lesson differs from the approved baseline; no changes committed.')
        for packet in css_packets():
            mission = packet['mission']
            record = seed_record(Challenge, 'mission_id', mission['id'], {'lesson': lesson, **{field: mission[field] for field in PUBLIC_FIELDS}})
            actual = set(record.prerequisites.values_list('mission_id', flat=True))
            expected = set(mission['prerequisites'])
            if (record.validation_rules != {} or record.related_tracks.exists() or (actual and actual != expected)
                    or (record.is_published and actual != expected)):
                raise CommandError('Existing CSS mission relationships/rules differ; no changes committed.')
            record.prerequisites.add(*Challenge.objects.filter(mission_id__in=expected))
        lesson.content = complete
        try:
            lesson.full_clean()
            lesson.save(update_fields=['content'])
            publish_catalog(missions=[packet['mission']['id'] for packet in css_packets()])
        except ValidationError:
            raise CommandError('CSS publication validation failed; no changes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write('CSS Kingdom validated (dry-run).' if options['dry_run'] else 'Published CSS Kingdom 7/7.')

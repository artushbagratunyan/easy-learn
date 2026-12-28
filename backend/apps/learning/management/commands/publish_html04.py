import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...html04_content import approved_html04, complete_html04_lesson
from ...models import Challenge, Lesson
from ...publication import publish_catalog
from ...registry import PREREQUISITES
from ...wave31_content import approved_payloads, extended_lesson
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = 'Publish approved HTML-04/v1 after the unchanged HTML-01–03 path.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        first = json.loads((Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/html-01.json').read_text('utf-8'))
        try:
            lesson = Lesson.objects.get(slug='html-foundations', is_published=True, track__slug='html', track__is_published=True)
        except Lesson.DoesNotExist:
            raise CommandError('Publish the approved HTML-01–03 path first.') from None
        for payload in [first, *approved_payloads()]:
            m = payload['mission']
            record = Challenge.objects.filter(mission_id=m['id'], lesson=lesson, is_published=True).first()
            if (record is None or any(getattr(record, field) != m[field] for field in PUBLIC_FIELDS)
                    or record.validation_rules != {} or record.related_tracks.exists()
                    or set(record.prerequisites.values_list('mission_id', flat=True)) != set(PREREQUISITES[m['id']])):
                raise CommandError('Published HTML baseline differs; no changes committed.')
        previous_lesson = extended_lesson(first['lessonContent'], approved_payloads())
        complete = complete_html04_lesson(first['lessonContent'])
        if lesson.content not in (previous_lesson, complete):
            from ...html_completion_content import complete_html_lesson
            full = complete_html_lesson(first['lessonContent'])
            if lesson.content != full:
                raise CommandError('Existing HTML lesson differs from the approved baseline.')
            complete = full
        if (lesson.title != 'Основы HTML'
                or lesson.objective != first['mission']['objective'] or lesson.order != 1):
            raise CommandError('Existing HTML lesson differs from the approved baseline.')
        m = approved_html04()['mission']
        record = seed_record(Challenge, 'mission_id', 'html-04', {'lesson': lesson, **{field: m[field] for field in PUBLIC_FIELDS}})
        actual = set(record.prerequisites.values_list('mission_id', flat=True))
        if (record.validation_rules != {} or record.related_tracks.exists()
                or (actual and actual != {'html-03'}) or (record.is_published and actual != {'html-03'})):
            raise CommandError('Existing HTML-04 rules or relationships differ; no changes committed.')
        record.prerequisites.add(Challenge.objects.get(mission_id='html-03'))
        lesson.content = complete
        try:
            lesson.full_clean()
            lesson.save(update_fields=['content'])
            publish_catalog(missions=['html-04'])
        except ValidationError:
            raise CommandError('HTML-04 publication validation failed; no changes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write('HTML-04 validated (dry-run).' if options['dry_run'] else 'Published html-04/v1.')

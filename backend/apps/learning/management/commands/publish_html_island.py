import json
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...html_completion_content import completion_payloads, complete_html_lesson
from ...html04_content import complete_html04_lesson
from ...models import Challenge, Lesson
from ...publication import publish_catalog
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = 'Atomically publish approved HTML-05/06/07 v1 after HTML-04; preserve prior data.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        # Reuse the strict 01–04 baseline guard; its writes roll back with this transaction.
        call_command('publish_html04', stdout=StringIO())
        lesson = Lesson.objects.get(slug='html-foundations')
        source = json.loads((Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/html-01.json').read_text('utf-8'))
        complete = complete_html_lesson(source['lessonContent'])
        if lesson.content not in (complete_html04_lesson(source['lessonContent']), complete):
            raise CommandError('HTML lesson differs from the approved baseline.')
        payloads = completion_payloads()
        for payload in payloads:
            mission = payload['mission']
            record = seed_record(Challenge, 'mission_id', mission['id'],
                                 {'lesson': lesson, **{field: mission[field] for field in PUBLIC_FIELDS}})
            actual = set(record.prerequisites.values_list('mission_id', flat=True))
            expected = set(mission['prerequisites'])
            if (record.validation_rules != {} or record.related_tracks.exists()
                    or (actual and actual != expected) or (record.is_published and actual != expected)):
                raise CommandError('Existing HTML completion relationships/rules differ; no changes committed.')
            record.prerequisites.add(*Challenge.objects.filter(mission_id__in=expected))
        lesson.content = complete
        try:
            lesson.full_clean()
            lesson.save(update_fields=['content'])
            publish_catalog(missions=[payload['mission']['id'] for payload in payloads])
        except ValidationError:
            raise CommandError('HTML completion publication validation failed; no changes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write('HTML Island validated (dry-run).' if options['dry_run'] else 'Published HTML Island 7/7.')

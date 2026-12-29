import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from ...models import Challenge, Track
from ...publication import public_missions, publish_catalog
from ...registry import PREREQUISITES, TRACK_SLUGS
from ...validators import get_validator, VALIDATORS
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help = 'Atomically publish approved final-01/v1; preserve all 28 missions and progress.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        try:
            path = Path(settings.BASE_DIR).parent / 'docs/learning/final-07/final-01-v1.json'
            packet = json.loads(path.read_text('utf-8'))
            m = packet['mission']
            if (packet['approved_contract'], m['id'], m['content_version'], m['check_type'],
                    m['lesson'], m['track'], m['order'], m['prerequisites'], m['related_tracks']) != (
                    'e4cc25c31938953ccc8baf82e21607149cfdef42', 'final-01', 1, 'final_composite',
                    None, None, 29, list(PREREQUISITES['final-01']), list(TRACK_SLUGS)):
                raise ValueError
        except (OSError, ValueError, KeyError, TypeError):
            raise CommandError('Approved final mission packet missing or invalid.') from None
        v = VALIDATORS.get(('final-01', 1))
        if not v or v.check_type != 'final_composite' or not callable(v.validate):
            raise CommandError('Final validator missing; publication blocked.')
        baseline = {c.mission_id: c for c in public_missions() if c.mission_id != 'final-01'}
        expected = set(PREREQUISITES) - {'final-01'}
        if set(baseline) != expected or any(c.content_version != (2 if key == 'html-01' else 1)
                                            for key, c in baseline.items()):
            raise CommandError('Publish all 28 approved mission versions first.')
        if any(not get_validator(c) for c in baseline.values()):
            raise CommandError('Baseline validators incomplete.')
        record = seed_record(Challenge, 'mission_id', 'final-01',
                             {'lesson': None, **{f: m[f] for f in PUBLIC_FIELDS}})
        required = set(m['prerequisites'])
        related = set(record.related_tracks.values_list('slug', flat=True))
        actual = set(record.prerequisites.values_list('mission_id', flat=True))
        if (record.validation_rules != {} or actual and actual != required
                or related and related != set(TRACK_SLUGS)
                or record.is_published and (actual != required or related != set(TRACK_SLUGS))):
            raise CommandError('Final mission relationships/rules drift; no writes committed.')
        record.prerequisites.add(*(baseline[key] for key in required))
        record.related_tracks.add(*Track.objects.filter(slug__in=TRACK_SLUGS, is_published=True))
        try:
            publish_catalog(missions=['final-01'])
        except ValidationError:
            raise CommandError('Final publication validation failed; no writes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write('Final mission validated (dry-run).' if options['dry_run'] else 'Published final mission; runtime29/29.')

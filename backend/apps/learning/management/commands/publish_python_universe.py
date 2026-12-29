from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.conf import settings
import json
from pathlib import Path
from ...python_content import python_packets, complete_python_lesson
from ...models import Challenge, Lesson
from ...publication import publish_catalog
from ...registry import PREREQUISITES
from ...validators import VALIDATORS
from .seed_learning_catalog import PUBLIC_FIELDS, seed_record


class Command(BaseCommand):
    help='Atomically publish approved Python02–07/v1; preserve Python01 and existing progress.'

    def add_arguments(self,parser):parser.add_argument('--dry-run',action='store_true')

    @transaction.atomic
    def handle(self,*args,**options):
        if any(not (v:=VALIDATORS.get((f'python-0{n}',1))) or v.check_type!='python_bounded' or not callable(v.validate) for n in range(2,8)):
            raise CommandError('Python validator registry incomplete: publication blocked.')
        first=json.loads((Path(settings.BASE_DIR).parent/'frontend/src/features/learning/fixtures/intro-missions.json').read_text('utf-8'))[2]
        initial=first['mission']
        try:
            lesson=Lesson.objects.get(slug=initial['lesson'],is_published=True,track__slug='python',track__is_published=True)
            baseline=Challenge.objects.get(mission_id='python-01',lesson=lesson,is_published=True)
        except (Lesson.DoesNotExist,Challenge.DoesNotExist):
            raise CommandError('Publish approved Python01 first.') from None
        if (any(getattr(baseline,f)!=initial[f] for f in PUBLIC_FIELDS) or baseline.validation_rules!={}
                or baseline.related_tracks.exists() or baseline.prerequisites.exists()):
            raise CommandError('Python01 baseline drift; no writes committed.')
        full=complete_python_lesson(first['lessonContent'])
        if (lesson.title!=first['lessonTitle'] or lesson.objective!=initial['objective'] or lesson.order!=1
                or lesson.content not in (first['lessonContent'],full)):
            raise CommandError('Python lesson drift; no writes committed.')
        packets=python_packets()
        for packet in packets:
            m=packet['mission']
            record=seed_record(Challenge,'mission_id',m['id'],{'lesson':lesson,**{f:m[f] for f in PUBLIC_FIELDS}})
            expected=set(PREREQUISITES[m['id']])
            actual=set(record.prerequisites.values_list('mission_id',flat=True))
            if (record.validation_rules!={} or record.related_tracks.exists() or actual and actual!=expected
                    or record.is_published and actual!=expected):
                raise CommandError('Python relationships/rules drift; no writes committed.')
            prerequisites=Challenge.objects.filter(mission_id__in=expected)
            if set(prerequisites.values_list('mission_id',flat=True))!=expected:
                raise CommandError('Publish all approved Python prerequisites first.')
            record.prerequisites.add(*prerequisites)
        try:
            lesson.content=full
            lesson.full_clean()
            lesson.save(update_fields=['content'])
            publish_catalog(missions=[p['mission']['id'] for p in packets])
        except ValidationError:
            raise CommandError('Python publication validation failed; no writes committed.') from None
        if options['dry_run']:transaction.set_rollback(True)
        self.stdout.write('Python Universe validated (dry-run).' if options['dry_run'] else 'Published Python Universe 7/7; catalog28/29.')

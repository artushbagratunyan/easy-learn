import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from ...models import Challenge, Lesson, Track
from ...publication import publish_catalog
from .seed_learning_catalog import seed_record, PUBLIC_FIELDS


class Command(BaseCommand):
    help = 'Publish the three first CSS, JavaScript and Python exercises without replacing existing content.'

    @transaction.atomic
    def handle(self, *args, **options):
        source = Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/intro-missions.json'
        payloads = json.loads(source.read_text('utf-8'))
        lessons, missions = [], []
        for payload in payloads:
            m = payload['mission']
            track = Track.objects.get(slug=m['track'], is_published=True)
            lesson = seed_record(Lesson, 'slug', m['lesson'], dict(track=track, title=payload['lessonTitle'],
                objective=m['objective'], content=payload['lessonContent'], order=1))
            challenge = seed_record(Challenge, 'mission_id', m['id'], dict(lesson=lesson, **{k: m[k] for k in PUBLIC_FIELDS}))
            challenge.prerequisites.set(Challenge.objects.filter(mission_id__in=m['prerequisites']))
            lessons.append(lesson.slug)
            missions.append(challenge.mission_id)
        publish_catalog(lessons=lessons, missions=missions)
        self.stdout.write(self.style.SUCCESS('Published css-01, javascript-01 and python-01.'))

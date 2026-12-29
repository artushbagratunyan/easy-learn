import json
from pathlib import Path
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from ...models import Challenge, Lesson, Track
from ...publication import publish_catalog
from ...registry import PREREQUISITES
from .seed_learning_catalog import seed_record, PUBLIC_FIELDS


class Command(BaseCommand):
    help = 'Publish the three first CSS, JavaScript and Python exercises without replacing existing content.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        source = Path(settings.BASE_DIR).parent / 'frontend/src/features/learning/fixtures/intro-missions.json'
        try:
            payloads = json.loads(source.read_text('utf-8'))
            expected = [('css-01', 'css', 'css-foundations', 'css_portal'),
                        ('javascript-01', 'javascript', 'javascript-foundations', 'js_greeting'),
                        ('python-01', 'python', 'python-foundations', 'python_greeting')]
            if not isinstance(payloads, list) or len(payloads) != len(expected):
                raise ValueError
            for payload, (identifier, track, lesson, check_type) in zip(payloads, expected):
                m = payload['mission']
                if (m['id'], m['track'], m['lesson'], m['check_type'], m['content_version'],
                        m['prerequisites']) != (identifier, track, lesson, check_type, 1, list(PREREQUISITES[identifier])):
                    raise ValueError
                if not all(field in m for field in PUBLIC_FIELDS):
                    raise ValueError
        except (OSError, ValueError, KeyError, TypeError):
            raise CommandError('Approved introductory payloads are missing or invalid.') from None
        lessons, missions = [], []
        for payload in payloads:
            m = payload['mission']
            track = Track.objects.get(slug=m['track'], is_published=True)
            content = payload['lessonContent']
            if m['id'] == 'css-01':
                from ...css_content import complete_css_lesson
                existing = Lesson.objects.filter(slug=m['lesson']).first()
                if existing and existing.content != content and existing.content == complete_css_lesson(content):
                    content = existing.content
            if m['id'] == 'javascript-01':
                from ...js_content import complete_js_lesson
                existing = Lesson.objects.filter(slug=m['lesson']).first()
                if existing and existing.content != content and existing.content == complete_js_lesson(content):
                    content = existing.content
            if m['id'] == 'python-01':
                from ...python_content import complete_python_lesson
                existing = Lesson.objects.filter(slug=m['lesson']).first()
                if existing and existing.content != content and existing.content == complete_python_lesson(content):
                    content = existing.content
            lesson = seed_record(Lesson, 'slug', m['lesson'], dict(track=track, title=payload['lessonTitle'],
                objective=m['objective'], content=content, order=1))
            challenge = seed_record(Challenge, 'mission_id', m['id'], dict(lesson=lesson, **{k: m[k] for k in PUBLIC_FIELDS}))
            actual = set(challenge.prerequisites.values_list('mission_id', flat=True))
            expected = set(m['prerequisites'])
            if (challenge.validation_rules != {} or challenge.related_tracks.exists()
                    or (actual and actual != expected) or (challenge.is_published and actual != expected)):
                raise CommandError('Existing introductory mission relationships or rules differ; review before publishing.')
            prerequisites = Challenge.objects.filter(mission_id__in=expected, is_published=True)
            if set(prerequisites.values_list('mission_id', flat=True)) != expected:
                raise CommandError('Publish approved introductory prerequisites first.')
            challenge.prerequisites.set(prerequisites)
            lessons.append(lesson.slug)
            missions.append(challenge.mission_id)
        try:
            publish_catalog(lessons=lessons, missions=missions)
        except ValidationError:
            raise CommandError('Introductory publication validation failed; no changes committed.') from None
        if options['dry_run']:
            transaction.set_rollback(True)
        self.stdout.write(self.style.SUCCESS('Introductory publication validated (dry-run).' if options['dry_run']
                                            else 'Published css-01, javascript-01 and python-01.'))

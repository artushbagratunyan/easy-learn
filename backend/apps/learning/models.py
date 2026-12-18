import json
import uuid

from django.core.exceptions import ValidationError
from django.core.validators import MaxLengthValidator, MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models, router
from django.db.models import Q
from django.utils import timezone

from .registry import APPROVED_CHECK_TYPES, FINAL_MISSION, PREREQUISITES, TRACK_SLUGS


def validate_text(value):
    if not value.strip():
        raise ValidationError("Enter non-blank text.")
    validate_utf8(value)


def validate_utf8(value):
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        raise ValidationError("Enter valid UTF-8 text.") from None


def validate_starter_code(value):
    validate_utf8(value)
    if len(value.encode("utf-8")) > 32768:
        raise ValidationError("Starter code must fit in 32768 UTF-8 bytes.")


def validate_text_list(value, max_items, max_length):
    if not isinstance(value, list) or not 1 <= len(value) <= max_items:
        raise ValidationError(f"Enter a list of 1 to {max_items} strings.")
    for item in value:
        if not isinstance(item, str) or len(item) > max_length:
            raise ValidationError(f"Each entry must be text of up to {max_length} characters.")
        validate_text(item)


def validate_hints(value):
    validate_text_list(value, 3, 2000)


def validate_public_criteria(value):
    validate_text_list(value, 20, 1000)


def validate_private_rules(value):
    if not isinstance(value, dict):
        raise ValidationError("Private validation rules must be a JSON object.")
    try:
        json.dumps(value, allow_nan=False, ensure_ascii=False).encode("utf-8")
    except (ValueError, TypeError, RecursionError):
        raise ValidationError("Private validation rules must contain valid UTF-8 JSON.") from None


def text_field(max_length, *, short=False):
    if short:
        return models.CharField(max_length=max_length, validators=[validate_text])
    return models.TextField(max_length=max_length, validators=[validate_text, MaxLengthValidator(max_length)])


class CheckRateWindow(models.Model):
    peer = models.CharField(max_length=45, primary_key=True)
    timestamps = models.JSONField()
    expires_at = models.FloatField(db_index=True)


class GuestActor(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.OneToOneField("sessions.Session", on_delete=models.CASCADE)
    created_at = models.DateTimeField(default=timezone.now, editable=False)
    expires_at = models.DateTimeField(db_index=True)


class Attempt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(GuestActor, on_delete=models.CASCADE)
    mission_id = models.SlugField(max_length=32)
    content_version = models.PositiveIntegerField()
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    passed = models.BooleanField()
    feedback = models.JSONField()
    code_digest = models.CharField(max_length=64)

    class Meta:
        constraints = [models.CheckConstraint(condition=Q(content_version__gte=1), name="attempt_version_positive")]


class MissionCompletion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(GuestActor, on_delete=models.CASCADE)
    mission_id = models.SlugField(max_length=32)
    content_version = models.PositiveIntegerField()
    completed_at = models.DateTimeField(default=timezone.now)
    provenance_kind = models.CharField(max_length=32, default="validated_attempt", editable=False)
    attempt = models.OneToOneField(Attempt, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("actor", "mission_id", "content_version"), name="completion_actor_mission_version"),
            models.CheckConstraint(condition=Q(content_version__gte=1), name="completion_version_positive"),
            models.CheckConstraint(condition=Q(provenance_kind="validated_attempt"), name="completion_validated_provenance"),
        ]

    def save(self, *args, **kwargs):
        if self._state.adding:
            using = kwargs.get("using") or router.db_for_write(MissionCompletion, instance=self)
            if not Attempt.objects.using(using).filter(pk=self.attempt_id, actor_id=self.actor_id,
                    mission_id=self.mission_id, content_version=self.content_version, passed=True).exists():
                raise ValidationError("Completion must originate from a successful attempt of the same actor and mission version.")
        return super().save(*args, **kwargs)


class AttemptReplay(models.Model):
    actor = models.ForeignKey(GuestActor, on_delete=models.CASCADE)
    mission_id = models.SlugField(max_length=32)
    key = models.UUIDField()
    fingerprint = models.CharField(max_length=64)
    response = models.JSONField()
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("actor", "mission_id", "key"), name="replay_actor_endpoint_key")]


class Track(models.Model):
    slug = models.SlugField(max_length=32, unique=True, choices=[(slug, slug) for slug in TRACK_SLUGS])
    name = text_field(100, short=True)
    description = text_field(2000)
    order = models.PositiveSmallIntegerField(unique=True, validators=[MinValueValidator(1), MaxValueValidator(4)])
    is_published = models.BooleanField(default=False)

    class Meta:
        ordering = ("order",)
        constraints = [
            models.CheckConstraint(condition=Q(slug__in=TRACK_SLUGS), name="learning_track_slug_allowed"),
            models.CheckConstraint(condition=Q(order__range=(1, 4)), name="learning_track_order_range"),
        ]

    def check_slug_immutability(self, using=None):
        if self.pk is not None and (
            Track.objects.using(using).filter(pk=self.pk, is_published=True).exclude(slug=self.slug).exists()
        ):
            raise ValidationError({"slug": "A published track slug cannot change."})

    def clean(self):
        self.check_slug_immutability(self._state.db)

    def save(self, *args, **kwargs):
        self.check_slug_immutability(kwargs.get("using") or router.db_for_write(Track, instance=self))
        return super().save(*args, **kwargs)


class Lesson(models.Model):
    slug = models.SlugField(max_length=64, unique=True)
    track = models.ForeignKey(Track, on_delete=models.PROTECT, related_name="lessons")
    title = text_field(160, short=True)
    objective = text_field(1000)
    content = text_field(20000)
    order = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(100)])
    is_published = models.BooleanField(default=False)

    class Meta:
        ordering = ("order", "slug")
        constraints = [
            models.UniqueConstraint(fields=("track", "order"), name="learning_lesson_track_order_unique"),
            models.CheckConstraint(condition=Q(order__range=(1, 100)), name="learning_lesson_order_range"),
        ]


class Challenge(models.Model):
    class Difficulty(models.TextChoices):
        STARTER = "starter"
        BASIC = "basic"
        ADVANCED = "advanced"

    mission_id = models.SlugField(
        max_length=32, unique=True, choices=[(mission_id, mission_id) for mission_id in PREREQUISITES],
    )
    lesson = models.ForeignKey(Lesson, on_delete=models.PROTECT, null=True, blank=True, related_name="missions")
    title = text_field(160, short=True)
    objective = text_field(1000)
    description = text_field(2000)
    instructions = text_field(8000)
    explanation = text_field(12000)
    starter_code = models.TextField(blank=True, validators=[validate_starter_code])
    hints = models.JSONField(validators=[validate_hints])
    expected_behavior = text_field(4000)
    check_type = models.CharField(max_length=32, validators=[RegexValidator(r"\A[a-z][a-z0-9_]*\Z")])
    public_criteria = models.JSONField(validators=[validate_public_criteria])
    difficulty = models.CharField(max_length=8, choices=Difficulty.choices)
    order = models.PositiveSmallIntegerField()
    prerequisites = models.ManyToManyField("self", symmetrical=False, blank=True, related_name="dependents")
    related_tracks = models.ManyToManyField(Track, blank=True, related_name="related_missions")
    validation_rules = models.JSONField(default=dict, blank=True, validators=[validate_private_rules])
    content_version = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    is_published = models.BooleanField(default=False)

    class Meta:
        ordering = ("order", "mission_id")
        constraints = [
            models.CheckConstraint(condition=Q(mission_id__in=tuple(PREREQUISITES)), name="learning_mission_id_allowed"),
            models.CheckConstraint(condition=Q(content_version__gte=1), name="learning_content_version_positive"),
            models.CheckConstraint(condition=Q(difficulty__in=("starter", "basic", "advanced")), name="learning_mission_difficulty_allowed"),
            models.CheckConstraint(
                condition=(
                    Q(mission_id=FINAL_MISSION, lesson__isnull=True, order=29)
                    | (~Q(mission_id=FINAL_MISSION) & Q(lesson__isnull=False, order__range=(1, 7)))
                ),
                name="learning_mission_lesson_and_order",
            ),
        ]

    def clean_fields(self, exclude=None):
        super().clean_fields(exclude=exclude)
        if "validation_rules" not in (exclude or ()):
            try:
                validate_private_rules(self.validation_rules)
            except ValidationError as error:
                raise ValidationError({"validation_rules": error.messages}) from None

    def check_id_immutability(self, using=None):
        if self.pk is not None and (
            Challenge.objects.using(using).filter(pk=self.pk).exclude(mission_id=self.mission_id).exists()
        ):
            raise ValidationError({"mission_id": "A mission ID cannot change."})

    def clean(self):
        self.check_id_immutability(self._state.db)
        if self.mission_id != FINAL_MISSION and self.lesson_id:
            track_slug = self.mission_id.partition("-")[0]
            if not Lesson.objects.using(self._state.db).filter(pk=self.lesson_id, track__slug=track_slug).exists():
                raise ValidationError({"lesson": "The lesson must belong to the mission's track."})
        if self.mission_id in APPROVED_CHECK_TYPES and self.check_type != APPROVED_CHECK_TYPES[self.mission_id]:
            raise ValidationError({"check_type": f"{self.mission_id} requires html_structure."})

    def save(self, *args, **kwargs):
        self.check_id_immutability(kwargs.get("using") or router.db_for_write(Challenge, instance=self))
        return super().save(*args, **kwargs)

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Prefetch, Q

from .models import Challenge, Lesson, Track
from .registry import APPROVED_CHECK_TYPES, FINAL_MISSION, PREREQUISITES, TRACK_SLUGS
from .validators import get_validator


def with_mission_relationships(queryset):
    return queryset.select_related("lesson__track").prefetch_related(
        Prefetch("prerequisites", queryset=Challenge.objects.only("mission_id", "order").order_by("mission_id")),
        Prefetch("related_tracks", queryset=Track.objects.only("slug", "order")),
    )


def validate_relationships(mission, *, complete):
    actual = {required.mission_id for required in mission.prerequisites.all()}
    expected = set(PREREQUISITES[mission.mission_id])
    if not actual <= expected or (complete and actual != expected):
        raise ValidationError("Prerequisites must match the approved mission registry.")

    related_tracks = {track.slug for track in mission.related_tracks.all()}
    if mission.mission_id == FINAL_MISSION:
        if complete and related_tracks != set(TRACK_SLUGS):
            raise ValidationError("The final mission must relate to all four tracks.")
    elif related_tracks:
        raise ValidationError("Only the final mission may have related tracks.")


@transaction.atomic
def publish_catalog(*, tracks=(), lessons=(), missions=()):
    """Validate a proposed publication together with the existing catalog."""
    targets = [
        (Track, "slug", set(tracks)),
        (Lesson, "slug", set(lessons)),
        (Challenge, "mission_id", set(missions)),
    ]
    published = {}
    for model, identifier, selected in targets:
        records = list(model.objects.all())
        if selected - {getattr(record, identifier) for record in records}:
            raise ValidationError("A requested catalog resource does not exist.")
        published[model] = {
            record.pk for record in records if record.is_published or getattr(record, identifier) in selected
        }
        for record in records:
            if record.pk in published[model]:
                record.full_clean()
                if model is Lesson and record.track_id not in published[Track]:
                    raise ValidationError("A published lesson requires a published track.")

    mission_orders = set()
    for mission in with_mission_relationships(Challenge.objects.all()):
        complete = mission.pk in published[Challenge]
        validate_relationships(mission, complete=complete)
        if not complete:
            continue
        if APPROVED_CHECK_TYPES.get(mission.mission_id) != mission.check_type or not get_validator(mission):
            raise ValidationError("This mission has no approved check type.")
        if mission.lesson_id:
            if mission.lesson_id not in published[Lesson]:
                raise ValidationError("A published mission requires a published lesson.")
            track_order = (mission.lesson.track_id, mission.order)
            if track_order in mission_orders:
                raise ValidationError("Published mission order must be unique within each track.")
            mission_orders.add(track_order)
        elif any(track.pk not in published[Track] for track in mission.related_tracks.all()):
            raise ValidationError("The final mission requires published related tracks.")

        mission_track = mission.mission_id.partition("-")[0]
        for prerequisite in mission.prerequisites.all():
            if prerequisite.pk not in published[Challenge]:
                raise ValidationError("A published mission requires published prerequisites.")
            if prerequisite.mission_id.startswith(f"{mission_track}-") and prerequisite.order >= mission.order:
                raise ValidationError("Same-track prerequisites must precede the mission.")

    for model, _, _ in targets:
        model.objects.filter(pk__in=published[model], is_published=False).update(is_published=True)


def public_missions(*, include_unsupported=False):
    queryset = Challenge.objects.filter(is_published=True).filter(
        Q(mission_id=FINAL_MISSION) | Q(lesson__is_published=True, lesson__track__is_published=True)
    ).defer("validation_rules")
    candidates = {}
    for mission in with_mission_relationships(queryset):
        if mission.mission_id not in PREREQUISITES:
            continue
        if not include_unsupported and (APPROVED_CHECK_TYPES.get(mission.mission_id) != mission.check_type
                                        or not get_validator(mission)):
            continue
        try:
            validate_relationships(mission, complete=True)
        except ValidationError:
            continue
        candidates[mission.mission_id] = mission

    while True:
        visible = {
            mission_id: mission for mission_id, mission in candidates.items()
            if all(required in candidates for required in PREREQUISITES[mission_id])
        }
        if len(visible) == len(candidates):
            return list(visible.values())
        candidates = visible

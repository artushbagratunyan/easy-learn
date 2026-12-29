"""Server-owned progress, using native Django DB sessions and SQLite transactions."""
import hashlib
import json
import re
import uuid
from datetime import timedelta
from functools import wraps
from math import ceil

from django.conf import settings
from django.contrib.sessions.backends.db import SessionStore
from django.contrib.sessions.backends.base import UpdateError
from django.contrib.sessions.models import Session
from django.core.exceptions import RequestDataTooBig
from django.db import DatabaseError, transaction
from django.db.models import F, Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.vary import vary_on_cookie

from .check_rate import check_retry_after
from .models import Attempt, AttemptReplay, GuestActor, MissionCompletion, Track
from .publication import public_missions
from .registry import PREREQUISITES
from .submissions import MAX_CODE_BYTES, json_error, read_body, unique_object
from .validators import get_validator

GUEST_COOKIE = "guest_sessionid"
IDLE_AGE = timedelta(days=30)
GUEST_AGE = timedelta(days=90)
ATTEMPT_AGE = timedelta(days=90)
REPLAY_AGE = timedelta(hours=24)


def progress_error(status, code, message):
    return JsonResponse({"error": {"code": code, "message": message}}, status=status)


def session_required():
    return progress_error(401, "guest_session_required", "Требуется гостевая сессия.")


def progress_view(method):
    def decorate(view):
        @never_cache
        @vary_on_cookie
        @csrf_protect
        @wraps(view)
        def wrapped(request, *args, **kwargs):
            if request.method != method:
                return json_error(405, headers={"Allow": method})
            if request.META.get("QUERY_STRING"):
                return json_error(400)
            if method == "POST" and request.content_type != "application/json":
                return json_error(415)
            try:
                with transaction.atomic():
                    return view(request, *args, **kwargs)
            except (DatabaseError, UpdateError):
                # The entire operation (including replay and session renewal) rolled back.
                return json_error(503)
        wrapped.json_submission_method = method
        return wrapped
    return decorate


def read_json(request):
    body = read_body(request)
    return json.loads(body.decode("utf-8"), object_pairs_hook=unique_object), body


def lock_guest(request):
    key = request.COOKIES.get(GUEST_COOKIE, "")
    if not re.fullmatch(r"[a-z0-9]{32}", key):
        return None
    # First database statement is a write. SQLite serializes writers before
    # reading their snapshot; select_for_update alone is a no-op on SQLite.
    actors = GuestActor.objects.filter(session_id=key)
    if not actors.update(expires_at=F("expires_at")):
        return None
    actor = actors.get()
    now = timezone.now()
    if actor.expires_at <= now or actor.created_at + GUEST_AGE <= now:
        return None
    store = SessionStore(session_key=key)
    if store.get("guest") is not True:
        return None
    actor.expires_at = min(now + IDLE_AGE, actor.created_at + GUEST_AGE)
    actor.save(update_fields=["expires_at"])
    # Refresh the native signed session data under the primary key on activity.
    store.set_expiry(actor.expires_at)
    store.save()
    return actor


def guest_cookie(response, actor):
    # Separate the guest cookie from Django's existing admin login cookie.
    response.set_cookie(
        GUEST_COOKIE, actor.session_id, max_age=max(0, ceil((actor.expires_at - timezone.now()).total_seconds())),
        path="/api/", httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite="Lax",
    )
    return response


@progress_view("POST")
def guest_session(request):
    try:
        data, _ = read_json(request)
    except RequestDataTooBig:
        return json_error(413)
    except (ValueError, RecursionError, OSError):
        return json_error(400)
    if data != {}:
        return json_error(400)
    retry_after = check_retry_after(request.META.get("REMOTE_ADDR", ""), scope="guest")
    if retry_after is not None:
        return json_error(429, headers={"Retry-After": str(retry_after)})
    actor = lock_guest(request)
    status = 200
    if actor is None:
        now = timezone.now()
        store = SessionStore()
        store["guest"] = True
        store.set_expiry(now + IDLE_AGE)
        store.create()
        actor = GuestActor.objects.create(session_id=store.session_key, created_at=now, expires_at=now + IDLE_AGE)
        status = 201
    return guest_cookie(JsonResponse({"actor": "guest", "expires_at": actor.expires_at.isoformat()}, status=status), actor)


def progress_snapshot(actor, missions):
    completed = set(MissionCompletion.objects.filter(actor=actor).values_list("mission_id", "content_version"))
    catalog = {mission.mission_id: mission for mission in missions}
    states = {}

    def state(mission_id):
        if mission_id not in states:
            mission = catalog[mission_id]
            if any(state(required) != "completed" for required in PREREQUISITES[mission_id]):
                states[mission_id] = "locked"
            elif (mission_id, mission.content_version) in completed:
                states[mission_id] = "completed"
            else:
                states[mission_id] = "available"
        return states[mission_id]

    entries = [{"mission_id": m.mission_id, "content_version": m.content_version,
                "state": state(m.mission_id), "requires": list(PREREQUISITES[m.mission_id])} for m in missions]
    worlds = []
    for track in Track.objects.filter(is_published=True):
        published = [m for m in entries if m["mission_id"].startswith(track.slug + "-")]
        worlds.append({"track": track.slug, "completed": sum(m["state"] == "completed" for m in published),
                       "published_total": len(published), "planned_total": 7})
    return {"worlds": worlds, "missions": entries}


@progress_view("GET")
def get_progress(request):
    retry_after = check_retry_after(request.META.get("REMOTE_ADDR", ""), scope="read", limit=120)
    if retry_after is not None:
        return json_error(429, headers={"Retry-After": str(retry_after)})
    actor = lock_guest(request)
    if actor is None:
        return session_required()
    return guest_cookie(JsonResponse(progress_snapshot(actor, public_missions())), actor)


def world_progress(actor, missions, mission):
    snapshot = progress_snapshot(actor, missions)
    if mission.mission_id == 'final-01':
        entry = next(m for m in snapshot['missions'] if m['mission_id'] == 'final-01')
        return {'track': None, 'completed': int(entry['state'] == 'completed'),
                'published_total': 1, 'next_mission_id': None}
    track = mission.lesson.track.slug
    world = next(w for w in snapshot["worlds"] if w["track"] == track)
    next_id = next((m["mission_id"] for m in snapshot["missions"]
                    if m["mission_id"].startswith(track + "-") and m["mission_id"] != mission.mission_id
                    and m["state"] == "available"), None)
    return {"track": track, "completed": world["completed"], "published_total": world["published_total"],
            "next_mission_id": next_id}


@progress_view("POST")
def submit_attempt(request, mission_id):
    try:
        body = read_body(request)
        raw_key = request.headers.get("Idempotency-Key", "")
        if not re.fullmatch(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}", raw_key):
            return json_error(400)
        key = uuid.UUID(raw_key)
    except RequestDataTooBig:
        return json_error(413)
    except (ValueError, RecursionError, OSError):
        return json_error(400)

    actor = lock_guest(request)
    if actor is None:
        return session_required()
    now = timezone.now()
    fingerprint = hashlib.sha256(body).hexdigest()
    replays = AttemptReplay.objects.filter(actor=actor, mission_id=mission_id, key=key)
    replay = replays.filter(expires_at__gt=now).first()
    if replay is not None:
        if replay.fingerprint != fingerprint:
            return guest_cookie(progress_error(409, "idempotency_conflict", "Ключ уже использован для другого запроса."), actor)
        return guest_cookie(JsonResponse(replay.response), actor)
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=unique_object)
        if not isinstance(data, dict) or set(data) != {"code", "content_version"}:
            return guest_cookie(json_error(400), actor)
        code = data["code"]
        version = data["content_version"]
        if not isinstance(code, str) or not code.strip() or type(version) is not int or not 1 <= version <= 2147483647:
            return guest_cookie(json_error(400), actor)
        encoded = code.encode("utf-8")
        if len(encoded) > MAX_CODE_BYTES:
            return guest_cookie(json_error(413), actor)
    except (ValueError, RecursionError):
        return guest_cookie(json_error(400), actor)
    missions = public_missions()
    mission = next((m for m in missions if m.mission_id == mission_id), None)
    if mission is None or (mission.lesson_id is None and mission_id != 'final-01'):
        return guest_cookie(json_error(404), actor)
    if version != mission.content_version:
        return guest_cookie(json_error(409), actor)
    entry = next(m for m in progress_snapshot(actor, missions)["missions"] if m["mission_id"] == mission_id)
    if entry["state"] == "locked":
        return guest_cookie(progress_error(403, "mission_locked", "Сначала завершите предыдущие миссии."), actor)
    retry_after = check_retry_after(request.META.get("REMOTE_ADDR", ""))
    if retry_after is not None:
        return guest_cookie(json_error(429, headers={"Retry-After": str(retry_after)}), actor)

    feedback = get_validator(mission).validate(code)
    attempt = Attempt.objects.create(actor=actor, mission_id=mission_id, content_version=version,
                                     created_at=now, passed=not feedback, feedback=feedback,
                                     code_digest=hashlib.sha256(encoded).hexdigest())
    completion = None
    if attempt.passed:
        record, created = MissionCompletion.objects.get_or_create(
            actor=actor, mission_id=mission_id, content_version=version,
            defaults={"attempt": attempt, "completed_at": now},
        )
        completion = {"id": str(record.id), "created": created}
    response = {"attempt_id": str(attempt.id), "mission_id": mission_id, "content_version": version,
                "passed": attempt.passed, "feedback": feedback, "completion": completion,
                "world_progress": world_progress(actor, missions, mission)}
    replays.delete()
    AttemptReplay.objects.create(actor=actor, mission_id=mission_id, key=key, fingerprint=fingerprint,
                                 response=response, expires_at=now + REPLAY_AGE)
    return guest_cookie(JsonResponse(response, status=201), actor)


@transaction.atomic
def purge_progress(now=None):
    # Obtain the SQLite writer lock before collecting cascades or nullable FKs.
    GuestActor.objects.filter(expires_at__lte=now or timezone.now()).update(expires_at=F("expires_at"))
    now = now or timezone.now()
    expired = GuestActor.objects.filter(Q(expires_at__lte=now) | Q(created_at__lte=now - GUEST_AGE))
    sessions = Session.objects.filter(pk__in=expired.values("session_id"))
    guests = expired.count()
    sessions.delete()
    replays, _ = AttemptReplay.objects.filter(expires_at__lte=now).delete()
    attempts = Attempt.objects.filter(created_at__lte=now - ATTEMPT_AGE)
    deleted = attempts.count()
    attempts.delete()
    return {"guests": guests, "replays": replays, "attempts": deleted}

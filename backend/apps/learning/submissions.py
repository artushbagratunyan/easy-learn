import json

from django.core.exceptions import RequestDataTooBig
from django.core.handlers.wsgi import WSGIRequest
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie

from .check_rate import check_retry_after
from .errors import error_payload
from .validators import get_validator
from .publication import public_missions

MAX_CODE_BYTES = 32768
MAX_BODY_BYTES = 65536


def json_error(status, *, fields=None, headers=None):
    payload = error_payload(status)
    if fields:
        payload["error"]["fields"] = fields
    return JsonResponse(payload, status=status, headers=headers)


class JsonSubmissionMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_view(self, request, view_func, view_args, view_kwargs):
        method = "POST" if view_func is check_mission else getattr(view_func, "json_submission_method", None)
        if method:
            if request.method != method:
                return json_error(405, headers={"Allow": method})
            if method == "POST" and request.content_type != "application/json":
                return json_error(415)
        if view_func is csrf_token and request.method not in ("GET", "HEAD"):
            return json_error(405, headers={"Allow": "GET, HEAD"})


def read_body(request):
    declared_length = request.META.get("CONTENT_LENGTH")
    if declared_length:
        try:
            length = int(declared_length)
        except (TypeError, ValueError):
            raise ValueError("Invalid Content-Length") from None
        if length < 0:
            raise ValueError("Invalid Content-Length")
        if length > MAX_BODY_BYTES:
            raise RequestDataTooBig

    stream = request
    if isinstance(request, WSGIRequest) and request.META.get("wsgi.input_terminated") is True:
        stream = request.META["wsgi.input"]
    body = bytearray()
    while len(body) <= MAX_BODY_BYTES:
        chunk = stream.read(MAX_BODY_BYTES + 1 - len(body))
        if not chunk:
            return body
        body.extend(chunk)
    raise RequestDataTooBig


def unique_object(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError
    return result


@never_cache
@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({"csrf_token": get_token(request)})


@csrf_protect
def check_mission(request, mission_id):
    retry_after = check_retry_after(request.META.get("REMOTE_ADDR", ""))
    if retry_after is not None:
        return json_error(429, headers={"Retry-After": str(retry_after)})
    if request.META.get("QUERY_STRING"):
        return json_error(400)
    # The legacy anonymous check remains available only for the original mission.
    # New missions require server-owned unlock and the Attempt API.
    if mission_id != "html-01":
        return json_error(404)
    mission = next(
        (mission for mission in public_missions(include_unsupported=True) if mission.mission_id == mission_id),
        None,
    )
    if mission is None:
        return json_error(404)
    validator = get_validator(mission)
    if validator is None:
        return json_error(400)

    try:
        body = read_body(request)
        data = json.loads(body.decode("utf-8"), object_pairs_hook=unique_object)
    except RequestDataTooBig:
        return json_error(413)
    except (ValueError, RecursionError, OSError):
        return json_error(400)

    if not isinstance(data, dict) or data.keys() - {"code", "content_version"}:
        return json_error(400)
    if "content_version" in data and (type(data["content_version"]) is not int
                                      or data["content_version"] != mission.content_version):
        return json_error(409)
    code = data.get("code")
    if not isinstance(code, str):
        return json_error(400, fields={"code": ["Требуется непустая строка."]})
    try:
        code_size = len(code.encode("utf-8"))
    except UnicodeEncodeError:
        return json_error(400)
    if code_size > MAX_CODE_BYTES:
        return json_error(413)
    if not code.strip():
        return json_error(400, fields={"code": ["Требуется непустая строка."]})

    feedback = validator.validate(code)
    return JsonResponse({"mission_id": mission_id, "content_version": mission.content_version,
                         "passed": not feedback, "feedback": feedback})

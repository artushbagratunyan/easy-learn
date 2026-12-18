"""Live concurrency, purge and backup tests against the disposable browser gate DB."""
import hashlib
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import timedelta
from pathlib import Path
from threading import Barrier
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from http.cookiejar import CookieJar
from urllib.request import HTTPCookieProcessor, build_opener

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:5174"
ENDPOINT = "/api/challenges/html-01/attempts/"
SOURCE = "<p>Добро пожаловать на остров!</p><!-- wave31-learner-code-sentinel -->"
BODY = json.dumps({"content_version": 2, "code": SOURCE}, ensure_ascii=False).encode()


def setup():
    if os.environ.get("WAVE31_DISPOSABLE_GATE") != "1" or not os.environ.get("DJANGO_DB_PATH"):
        raise RuntimeError("Run only through tools/run_security_gate.py with its disposable DB.")
    sys.path.insert(0, str(ROOT / "backend"))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django
    django.setup()


def post(cookie, token, key, body=BODY):
    request = Request(BASE + ENDPOINT, data=body, headers={"Cookie": cookie, "X-CSRFToken": token,
                       "Origin": BASE, "Content-Type": "application/json", "Idempotency-Key": str(key)})
    try:
        with urlopen(request, timeout=30) as response:
            return response.status, json.load(response)
    except HTTPError as error:
        return error.code, json.load(error)


def new_guest():
    jar = CookieJar()
    opener = build_opener(HTTPCookieProcessor(jar))
    with opener.open(BASE + "/api/csrf/") as response:
        token = json.load(response)["csrf_token"]
    request = Request(BASE + "/api/guest-session/", data=b"{}", headers={"X-CSRFToken": token,
                      "Origin": BASE, "Content-Type": "application/json"})
    with opener.open(request, timeout=30) as response:
        assert response.status == 201
    cookies = {cookie.name: cookie.value for cookie in jar}
    return cookies, token, "; ".join(f"{name}={value}" for name, value in cookies.items())


def verify_restore():
    from django.test import Client
    from apps.learning.models import Attempt, GuestActor, MissionCompletion
    data = json.load(sys.stdin)
    client = Client(enforce_csrf_checks=True, HTTP_HOST="127.0.0.1")
    for name, value in data["cookies"].items():
        client.cookies[name] = value
    actor = GuestActor.objects.get(session_id=data["cookies"]["guest_sessionid"])
    before = Attempt.objects.filter(actor=actor).count()
    response = client.post(ENDPOINT, BODY, content_type="application/json", HTTP_X_CSRFTOKEN=data["token"],
                           HTTP_IDEMPOTENCY_KEY=data["key"])
    assert response.status_code == 200 and response.json() == data["result"]
    assert Attempt.objects.filter(actor=actor).count() == before
    response = client.post(ENDPOINT, BODY, content_type="application/json", HTTP_X_CSRFTOKEN=data["token"],
                           HTTP_IDEMPOTENCY_KEY=str(uuid.uuid4()), REMOTE_ADDR="192.0.2.10")
    assert response.status_code == 201 and response.json()["completion"] == {"id": data["result"]["completion"]["id"], "created": False}
    assert MissionCompletion.objects.filter(actor=actor).count() == 1
    print("PASS restored disposable SQLite backup: replay and new key preserve original Completion")


def main():
    from django.db import close_old_connections, connection
    from django.utils import timezone
    from apps.learning.models import Attempt, AttemptReplay, GuestActor, MissionCompletion
    from apps.learning.progress import purge_progress

    cookies, token, cookie = new_guest()
    actor = GuestActor.objects.get(session_id=cookies["guest_sessionid"])
    key = uuid.uuid4()
    barrier = Barrier(20)

    def repeated(_):
        barrier.wait(timeout=15)
        return post(cookie, token, key)

    with ThreadPoolExecutor(max_workers=20) as pool:
        results = list(pool.map(repeated, range(20)))
    statuses = [status for status, _ in results]
    assert statuses.count(201) == 1 and statuses.count(200) == 19, statuses
    original = next(result for status, result in results if status == 201)
    assert all(result == original for _, result in results)
    assert Attempt.objects.filter(actor=actor).count() == 1
    assert MissionCompletion.objects.filter(actor=actor).count() == 1
    assert AttemptReplay.objects.filter(actor=actor).count() == 1
    assert Attempt.objects.get(actor=actor).code_digest == hashlib.sha256(SOURCE.encode()).hexdigest()
    assert "wave31-learner-code-sentinel" not in json.dumps(AttemptReplay.objects.get(actor=actor).response)
    assert post(cookie, token, key, BODY + b" ")[0] == 409
    print("PASS 20 concurrent HTTP same-key requests: 1 × 201, 19 × 200, one Attempt and one Completion")

    barrier = Barrier(4)

    def distinct(_):
        barrier.wait(timeout=15)
        return post(cookie, token, uuid.uuid4())

    with ThreadPoolExecutor(max_workers=4) as pool:
        other_results = list(pool.map(distinct, range(4)))
    assert all(status == 201 and result["completion"] == {"id": original["completion"]["id"], "created": False}
               for status, result in other_results), [status for status, _ in other_results]
    assert Attempt.objects.filter(actor=actor).count() == 5
    print("PASS 4 concurrent distinct keys: 4 additional Attempts, same Completion")

    with tempfile.TemporaryDirectory(prefix="wave31-restore-") as temp:
        backup = Path(temp) / "backup.sqlite3"
        with closing(sqlite3.connect(os.environ["DJANGO_DB_PATH"])) as source, closing(sqlite3.connect(backup)) as target:
            source.backup(target)
        env = dict(os.environ, DJANGO_DB_PATH=str(backup))
        subprocess.run([sys.executable, __file__, "--restore-check"], env=env, check=True, timeout=40,
                       input=json.dumps({"cookies": cookies, "token": token, "key": str(key), "result": original}), text=True)

    first_attempt = Attempt.objects.get(pk=original["attempt_id"])
    Attempt.objects.filter(pk=first_attempt.pk).update(created_at=timezone.now() - timedelta(days=90))
    AttemptReplay.objects.filter(actor=actor, key=key).update(expires_at=timezone.now())
    barrier = Barrier(3)

    def clean():
        close_old_connections()
        barrier.wait(timeout=15)
        try:
            return purge_progress()
        finally:
            close_old_connections()

    def new_attempt():
        barrier.wait(timeout=15)
        return post(cookie, token, uuid.uuid4())

    def read_progress():
        barrier.wait(timeout=15)
        with urlopen(Request(BASE + "/api/progress/", headers={"Cookie": cookie}), timeout=30) as response:
            return response.status, json.load(response)

    with ThreadPoolExecutor(max_workers=3) as pool:
        cleanup = pool.submit(clean)
        write = pool.submit(new_attempt)
        read = pool.submit(read_progress)
        assert cleanup.result()["attempts"] >= 1
        status, result = write.result()
        assert status == 201 and result["completion"] == {"id": original["completion"]["id"], "created": False}
        status, data = read.result()
        assert status == 200 and data["missions"][0]["state"] == "completed"
    completion = MissionCompletion.objects.get(actor=actor)
    assert completion.attempt_id is None and str(completion.id) == original["completion"]["id"]
    assert Attempt.objects.filter(actor=actor).count() == 5
    assert not AttemptReplay.objects.filter(actor=actor, key=key).exists()
    print("PASS concurrent purge/POST/GET: expired Attempt and replay removed, original Completion and unlock preserved")

    expired_cookies, expired_token, expired_cookie = new_guest()
    expired_actor = GuestActor.objects.get(session_id=expired_cookies["guest_sessionid"])
    assert post(expired_cookie, expired_token, uuid.uuid4())[0] == 201
    GuestActor.objects.filter(pk=expired_actor.pk).update(expires_at=timezone.now())
    barrier = Barrier(2)

    def expired_post():
        barrier.wait(timeout=15)
        return post(expired_cookie, expired_token, uuid.uuid4())

    with ThreadPoolExecutor(max_workers=2) as pool:
        cleanup = pool.submit(clean)
        write = pool.submit(expired_post)
        assert cleanup.result()["guests"] >= 1
        status, error = write.result()
        assert status == 401 and error["error"]["code"] == "guest_session_required"
    assert not GuestActor.objects.filter(pk=expired_actor.pk).exists()
    assert not MissionCompletion.objects.filter(actor_id=expired_actor.pk).exists()
    assert not Attempt.objects.filter(actor_id=expired_actor.pk).exists()
    print("PASS expired guest purge versus POST: 401 and all expired-owner data removed")
    connection.close()


if __name__ == "__main__":
    setup()
    if "--restore-check" in sys.argv:
        verify_restore()
    else:
        main()

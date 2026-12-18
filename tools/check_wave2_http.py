"""Live same-origin Wave 2 API smoke test through the Vite proxy.

Run after starting Django on 127.0.0.1:8000 and Vite on 127.0.0.1:5173.
"""
import json
import os
from concurrent.futures import ThreadPoolExecutor
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, Request, build_opener

ROOT = os.environ.get("WAVE_HTTP_BASE", "http://127.0.0.1:5173")
VALID_HTML = '<p>Добро пожаловать на остров!</p>'



def main():
    opener = build_opener(HTTPCookieProcessor(CookieJar()))
    with opener.open(Request(ROOT + "/api/csrf/", headers={"Accept": "application/json"})) as response:
        assert response.status == 200
        assert "no-store" in response.headers["Cache-Control"]
        token = json.load(response)["csrf_token"]

    for source, expected in ((VALID_HTML, True), (VALID_HTML.replace("остров", "маяк"), False)):
        request = Request(ROOT + "/api/challenges/html-01/check/",
                          data=json.dumps({"code": source}, ensure_ascii=False).encode("utf-8"),
                          headers={"Accept": "application/json", "Content-Type": "application/json", "X-CSRFToken": token})
        with opener.open(request) as response:
            result = json.load(response)
            assert response.status == 200
            assert result["mission_id"] == "html-01"
            assert result["passed"] is expected
            assert result["feedback"] == ([] if expected else [{
                "criterion": "text",
                "message": "Сохрани текст «Добро пожаловать на остров!» — сейчас меняются только теги.",
            }])
            print("PASS via Vite proxy:", "valid solution" if expected else "targeted text feedback")

    def concurrent_check(_):
        request = Request(ROOT + "/api/challenges/html-01/check/",
                          data=json.dumps({"code": VALID_HTML}, ensure_ascii=False).encode("utf-8"),
                          headers={"Accept": "application/json", "Content-Type": "application/json", "X-CSRFToken": token})
        try:
            with opener.open(request) as response:
                return response.status
        except HTTPError as error:
            return error.code

    with ThreadPoolExecutor(max_workers=12) as pool:
        statuses = list(pool.map(concurrent_check, range(20)))
    assert all(status in (200, 429) for status in statuses), statuses
    assert statuses.count(200) <= 8, statuses
    assert 429 in statuses, statuses
    print("PASS via Vite proxy: concurrent rate limiting", {status: statuses.count(status) for status in set(statuses)})


if __name__ == "__main__":
    main()

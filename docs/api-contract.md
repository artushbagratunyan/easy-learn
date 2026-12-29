# Easy Learn — единый контракт контента и API

Версия проекта контракта: **0.1, 29.11.2026**. Подготовлен COUnT на основе
[предложения Artush](wave0-api-proposal.md) и [контента Hayk](learning/wave-0-content.md).
Статус согласования: [журнал решений](wave-0-decisions.md). В Wave 1 реализованы
модели каталога и пять перечисленных ниже GET endpoints, а также существующий
`GET /api/health/` → `200 {"status":"ok"}`. В ветке Wave 2 реализованы
CSRF bootstrap и POST-проверка только для `html-01`. Описание Wave 0 ниже сохраняет исторический контекст.

Обновление Wave 3.0 (09.12.2026): html-01 v2 «Первые слова», один fragment p/div.
MissionDetail дополнен обязательным `content_version` (positive integer).
MissionSummary не меняется. Версии и новые критерии ниже относятся к текущему API;
старый материал Wave 0 остаётся историей, не рубрикой нового задания.

## Модель данных

Внутренние PK — BigAutoField, никогда не являются публичным mission ID.
Все строки — Unicode; длины в символах, лимиты HTTP и кода — в байтах UTF-8.

- **Track:** `id` PK; `slug` SlugField(32), globally unique, immutable after
  publication, enum `html|css|javascript|python`; `name` CharField(100);
  `description` TextField(max 2000); `order` PositiveSmallIntegerField,
  unique, 1–4. Четыре мира, по семь Challenge; пятый мир не создаём.
- **Lesson:** `id` PK; `slug` SlugField(64), globally unique (например,
  `html-foundations`); `track` ForeignKey(Track, PROTECT), required;
  `title` CharField(160); `objective` TextField(max 1000);
  `content` TextField(max 20000), reviewed plain text at first;
  `order` PositiveSmallIntegerField (1–100), unique with track.
- **Challenge:** `id` PK; `mission_id` SlugField(32), globally unique,
  immutable (`html-01`…`html-07`, `css-01`…`css-07`,
  `javascript-01`…`javascript-07`, `python-01`…`python-07`, `final-01`);
  `lesson` ForeignKey(Lesson, PROTECT), nullable **only for final-01**;
  `title` CharField(160); `objective` max 1000; `description` max 2000;
  `instructions` max 8000; `explanation` max 12000 (TextFields);
  `starter_code` TextField, max 32768 bytes; `hints` JSONField list of
  1–3 strings, each max 2000; `expected_behavior` TextField(max 4000);
  `check_type` CharField(32); `public_criteria` JSONField list of 1–20
  strings, each max 1000; `order` PositiveSmallIntegerField;
  `difficulty` enum `starter|basic|advanced`.
- `Challenge.content_version`: PositiveIntegerField, ≥1; существующие записи
  после schema migration имеют 1, новая html-01 имеет 2. Проверять можно только
  явно зарегистрированную пару mission ID/version с совпадающим check_type.
- `Challenge.prerequisites`: directed M2M to Challenge, no self references,
  duplicates or cycles; validate the whole content graph before publication.
  Every referenced ID must exist. Requirements within a track precede the
  dependent mission. Cross-track requirements follow the registry.
- `Challenge.related_tracks`: M2M Track, used for final-01 only; all four
  tracks required. Ordinary missions derive track from `lesson.track`, so
  there is no second mutable track FK to contradict the lesson.
  Ordinary order is 1–7, unique within derived track (validate across lessons
  transactionally when publishing). `final-01`: lesson null, order 29,
  prerequisites `html-07, css-07, javascript-07, python-07`.
- Private `validation_rules` JSONField and future hidden TestCases are
  available only to trusted validation/admin code. Serializers use an explicit
  public allowlist, never `fields='__all__'`. Hidden data must not appear in
  hints, errors, logs, fixtures served to the browser or result objects.

`Attempt`, `Progress`, `User`, `TestCase` are future extensions. Django's
built-in auth tables are infrastructure, not implemented learner accounts.
Future attempts refer to Challenge and an authenticated owner or a separately
designed guest session; progress uses trusted server results. No new tables,
migrations or progress storage are added in Wave 0.

## Публичная миссия

Required fields and types:

- `id`: stable mission ID string (maps to `mission_id`, not PK).
- `content_version`: положительное целое, идентичность учебной редакции.
- `track`: one of four slugs; null only for final-01.
- `lesson`: global lesson slug; null only for final-01.
- `title`, `objective`, `description`, `instructions`, `explanation`,
  `starter_code`, `expected_behavior`: strings with limits above.
- `hints`, `public_criteria`, `prerequisites`: arrays of strings (last one
  contains mission IDs); `order`: integer; `difficulty`: enum above;
  `check_type`: `html_structure` for html-01. Other check types require a
  separate specification and must not imply executable support.
- `related_tracks`: present only for final-01, array of the four slugs.

`description` is the story/context, `objective` the skill, `instructions` the
action, `explanation` the teaching text and `expected_behavior` the observable
result. These serve different purposes. `validation_type` from Artush is renamed
to `check_type`; it is not duplicated. A post-success solution/explanation is
a future separate field, not a hidden answer accidentally included here.

Example (short prose, but real first-mission values):

```json
{
  "id": "html-01", "track": "html", "lesson": "html-foundations",
  "title": "Семантический маяк",
  "objective": "Обозначить структуру страницы семантическими элементами.",
  "description": "На острове строится стартовая табличка со списком троп.",
  "instructions": "Создай header с h1 Маяк острова, затем main с h2 Выбери тропу и ul из трёх текстовых пунктов: Лесная тропа, Береговая тропа, Горная тропа. Сохрани title.",
  "explanation": "header обозначает вводную часть, main — главное содержание, ul и li — список.",
  "starter_code": "<!doctype html>\n<html lang=\"ru\"><head><meta charset=\"utf-8\"><title>Маяк острова</title></head><body></body></html>",
  "hints": ["Помести h1 внутрь header.", "После header добавь main с h2.", "После h2 добавь ul с тремя li."],
  "expected_behavior": "Два заголовка и три названия троп в заданном порядке.",
  "check_type": "html_structure",
  "public_criteria": ["Одна шапка и одна основная область.", "Три текстовых пункта в заданном порядке.", "Заголовок вкладки сохранён."],
  "order": 1, "difficulty": "starter", "prerequisites": []
}
```

Полный нормативный текст, стартовый код и критерии html-01 находятся в
[учебной спецификации](learning/wave-0-content.md#html-01--семантический-маяк).
Пример не заменяет её. Контент/API должны собираться из одного источника
при реализации, а не расходящихся копий этих примеров.

## API (GET реализованы в Wave 1; POST html-01 — в ветке Wave 2)

JSON only, same-origin, no wildcard CORS. Trailing slash required.
GET endpoints are anonymous read-only and contain only published content.

- `GET /api/tracks/` → 200 `{"results":[{"slug":"html","name":"HTML Island","description":"Семантическая структура страницы","order":1,"mission_count":7}]}`.
  Return all four tracks, sorted by order. Final mission is not counted twice.
- `GET /api/tracks/{slug}/` → 200 the same track fields, plus
  `lessons:[{"slug":"html-foundations","title":"Основы HTML","objective":"Создать структуру страницы","order":1}]`
  and `missions:[{"id":"html-01","title":"Первые слова","order":1,"difficulty":"starter","prerequisites":[]}]`.
  Entries shown are schema examples, not the complete catalog.
- `GET /api/lessons/?track=html` → 200 `{"results":[LessonSummary]}`;
  track required and validated (400 on invalid query). Sorted by order;
  at most 100 lessons per track, no pagination needed for this catalog.
- `GET /api/lessons/{slug}/` → 200
  `{slug, track, title, objective, content, order, missions:[MissionSummary]}`.
- `GET /api/challenges/{id}/` → 200 the public mission schema above.
  `/api/challenges/final-01/` works without a fifth Track. No nested alias
  `/api/tracks/html/challenges/html-01/`; Hayk's draft URL is superseded.
- `POST /api/challenges/{id}/check/`: `Content-Type: application/json`,
  body `{"code":"<HTML fragment>","content_version":2}`. Для совместимости
  исходного анонимного transport версия может быть опущена: проверяется текущая
  версия без сохранения результата. Текущий frontend всегда передаёт версию и
  требует её совпадения в ответе. Несовпадение/нецелая версия → 409
  `content_version_conflict`. Unknown fields, non-string code,
  empty/whitespace-only code and unsupported check types → 400.
  Only explicitly enabled check types accepted. No user ID, passed flag,
  reward or client validation result is accepted as authority.
  Valid request → 200 `{"mission_id":"html-01","content_version":2,"passed":false,"feedback":[{"criterion":"paragraph","message":"Для абзаца нужен тег p. Замени открывающий и закрывающий div."}]}`.
  Для html-01/v2 критерии: paragraph, text, syntax; прямой вызов валидатора
  дополнительно возвращает empty, но HTTP пустой код отклоняет до parser.
  A solution failing structural criteria, including malformed HTML, returns
  200 with passed false, not a server error. Feedback contains only safe
  public criterion IDs/messages; never raw reflected HTML or hidden cases.

The field sets in braces are schema notation, not literal JSON responses.
Unknown/unpublished resources → 404; method not allowed → 405;
unsupported media → 415; input too large → 413; CSRF/permission failure → 403;
rate limit → 429 with Retry-After; unexpected error → sanitized 500.

Uniform API error (except existing Wave 0 health):
`{"error":{"code":"invalid_input","message":"Некорректные данные.","fields":{"code":["Требуется непустая строка."]}}}`.
`fields` may be omitted. Query/path strings are validated; error messages do
not contain submitted code, SQL, private criteria, secrets or stack traces.

## Limits, permissions and trust

- Code max **32768 UTF-8 bytes**; JSON request body max **65536 bytes** to
  account for encoding overhead. The Wave 2 application reader enforces the
  actual size; HTTP edge enforcement remains a deployment requirement. Requests exceeding
  either limit → 413 before parsing/validation work. JSON escape overhead can
  reach the body limit before the code limit; both limits apply independently.
- Wave 2 guest check budget: 10 requests/minute/direct client IP, SQLite store,
  plus a deployment-wide capacity limit before exposure. Never trust arbitrary
  X-Forwarded-For; proxies and addresses require explicit deployment policy.
  The application limit is active in the Wave 2 branch; edge capacity remains open.
- Guest checks may return feedback only; no durable progress, ranking or
  rewards. Future authenticated writes enforce ownership per object. Catalog
  writes are staff-only, outside the public API contract.
- All check POSTs require explicit CSRF protection, including anonymous
  checks (DRF SessionAuthentication alone does not enforce anonymous CSRF).
  Wave 2 same-origin `GET /api/csrf/` → 200 `{"csrf_token":"masked token"}`,
  Cache-Control no-store, sets Django CSRF cookie; frontend sends the token in
  X-CSRFToken. This supports HTTP-only CSRF cookies without disabling them.
  CSRF bootstrap is implemented for `html-01`. No authenticated LAN
  writes are claimed; exact trusted origins must be configured before such
  testing. The LAN proxy's changeOrigin does not bypass CSRF.
- Treat source, content, URL params and feedback as untrusted text in React.
  No eval, subprocess execution, external fetches or rendering in the trusted
  DOM. Wave 2 HTML validation parses structure only with **html5lib==1.1**
  strict mode and no network/execution. The installed environment was audited.
- html-01 normalization, tree/allowlist/error policy follow the learning spec.
  Parser cost must be bounded; structural checks are trusted server work,
  preview messages never establish success. Python execution requires a
  separate threat model and isolated runner under [SECURITY](../SECURITY.md).

## English summary

This 0.1 contract unifies Artush's Track/Lesson/Challenge model with Hayk's
stable mission IDs and learning fields. Four tracks have seven missions each;
one final mission links all four without creating another world. Public data
uses explicit allowlists; validation rules and hidden tests stay private.
Health and the five read-only catalog endpoints are implemented in Wave 1.
CSRF bootstrap and html-01 checking are implemented; Wave 3.0 adds versioned fragment checking. Team approval is recorded separately and must not
be inferred from this document or from successful builds.


## FINAL-07B — approved final-01/v1 extension

Final mission is cross-track, lesson/track=null,order29,related_tracks=all four
worlds, check_type=final_composite. Prerequisites are the four concluding07
missions; the existing recursive graph requires all28current completions.
POST /api/challenges/final-01/attempts/ keeps the exact existing fields
{content_version:1,code:string} and Idempotency-Key. code is a JSON string with
exactly four nonempty string properties html/css/javascript/python. Duplicate
or additional keys and malformed/nonstring data fail validation. Client passed,
preview state, rewards and actor IDs are never accepted. Aggregate code32KiB,
body64KiB, JS/Python each8KiB; existing tighter guards plus overall500ms apply.

One Attempt and one Completion, only when all four existing07rubrics pass.
Feedback criteria are envelope/limit or a language prefix plus the original
criterion (for example python.cases); at most one safe error per part.
world_progress is explicitly {track:null,completed:0|1,published_total:1,
next_mission_id:null} only for final-01. Old28response schemas remain unchanged.
GET progress retains four worlds and adds final-01 in the missions array, not
a fifth world. Fresh GET current completions authorize the29/29 screen; replay
is an immutable historical response, not fresh unlock evidence. Final catalog
publication is explicit/atomic and does not alter old PK/version/progress.

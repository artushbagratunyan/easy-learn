# Wave 3.1 — локальный security review backend и интеграции

18.12.2026. Artush, рабочая ветка `feature/artush-wave31-progress-engine`.
Base `3e1a4389dcc0198bc9b3abf6b3fe2b6e5f5f6636` (PR #36 в dev).
Это автоматизированная проверка и review собственной реализации. Независимая
приёмка Artush и review COUnT остаются открытыми.

## Реализация и границы

- Server-owned `GuestActor` привязан к нативной DB session Django, cookie
  `guest_sessionid` защищена HttpOnly, SameSite=Lax, Secure в production.
  Возвращаются только actor=guest и expires_at. Запросы с чужими owner/actor IDs
  отклоняются. GET progress требует живого гостя. CSRF middleware проверяет
  изменяющие запросы, Origin передаётся прежним Vite proxy.
- `Attempt`, `MissionCompletion`, `AttemptReplay` сохраняются атомарно.
  Уникальность actor/mission/version и проверка принадлежности, успешности и
  версии первоначальной попытки защищают Completion. Nullable FK SET_NULL
  сохраняет минимальный provenance после удаления Attempt.
- SQLite writer lock предшествует чтению состояния гостя и replay. Scope
  повтора — actor/mission endpoint, SHA-256 точного тела на 24 часа. Повтор
  возвращает исходный ответ, другой body получает 409. Ошибка записи вызывает
  rollback/503. Прежний shared fail-closed rate limiter ограничивает новые
  Attempt, а отдельные окна ограничивают гостевой старт и чтение прогресса.
- Версии и prerequisites проверяются по опубликованному каталогу и доверенному
  registry. Legacy check html-01 остаётся анонимной обратной связью. Новые
  миссии проверяются через Attempt после server unlock.
- Строгий разбор html-02/v1 и html-03/v1 ограничивает разрешённые теги, атрибуты,
  глубину, число элементов и явные закрытия до проверки структуры и текста.
  HTML entities, whitespace и комментарии обрабатываются согласно рубрике.
  В frontend отдельные профили ограничивают теги, CSP, пустой sandbox и
  экранирование сохраняются. Прогресс и unlock приходят с сервера. Клиент
  удерживает исходный код и ключ повтора в памяти; сервер хранит ключ и
  fingerprint 24 часа без исходного кода.
- `publish_wave31` проверяет approved baseline, validator registry и JSON,
  сохраняет PK html-01 и урока, добавляет две главы и связи транзакционно.
  `purge_progress` идемпотентен, отдельный worker и порядок восстановления
  описаны в [operations](wave-3.1-operations.md).

## Результаты локальных проверок

| Проверка | Статус | Доказательство |
| --- | --- | --- |
| Frontend | PASS | 62/62, production build 78 modules, npm ci и npm audit без findings |
| Django | PASS | 77/77, system check, migration drift, 16 тестов Wave 3.1 |
| Зависимости Python | PASS | Python 3.14.6, Django 5.2.20, hash-locked install, pip check, PyPI+OSV без findings |
| Production settings | PASS | W005/W021 отложены до review доменов |
| Миграции и публикация | PASS | Disposable clean install, upgrade 0002→0003/0004, dry-run, повтор publication/seed, PK preserved |
| Chromium 159.0.8154.108 | PASS | Security gate, Wave 2.1 routes/theme/art/6 viewports, Wave 3.0 first-screen check/UX |
| Live Wave 3.1 | PASS | Реальный Django/Vite, locked deep link, html-01→02→03, retry после commit/потери HTTP-ответа, reload 3/3 |
| HTTP concurrency | PASS | 20 запросов с одним ключом: 1×201, 19×200, 1 Attempt, 1 Completion; 4 distinct keys — 4 дополнительные Attempt, прежний Completion |
| Shared rate limiter | PASS | 20 одновременных legacy check: 8×200, 12×429 после 2 предыдущих проверок; независимые guest/read budgets проверены Django suite |
| Retention | PASS | Границы 24h/30d/90d, SET_NULL, конкурирующий purge/POST/GET, истёкший гость против POST/401 |
| Backup | PASS | SQLite backup в отдельной временной БД, replay и новый key сохраняют Completion |
| Source privacy | PASS | SHA-256 digest, synthetic marker отсутствует в JSON replay, disposable SQLite и server logs |
| GitHub Actions для этой ветки | NOT RUN | Публикация ветки требует отдельного разрешения |
| Независимое review и ручная/device QA | NOT RUN | Artush/COUnT, реальные устройства и оставшиеся браузеры |
| Production deployment | NOT RUN | TLS/proxy, worker supervision/SLA, ACL и реальные backup/restore требуют evidence |

Первый frontend запуск внутри sandbox завершился ошибкой разрешения esbuild
при чтении родительского каталога. Разрешённый повтор вне sandbox прошёл.
Первый полный browser gate завершился FAIL из-за `ResizeObserver` после
размонтирования редактора. Исправлен lifecycle callback; повторный полный
gate прошёл с прежними проверками. Browser gate использует одноразовую SQLite
и собственные loopback серверы. В отдельной HTTP suite окно rate-limit
очищается между независимыми тестами исключительно в disposable БД.

## Открытые gates

Пользовательская БД не мигрировалась. Проверка HSTS subdomains/preload,
реальных TLS, reverse proxy, Windows ACL, production backup и worker
supervision остаётся deployment blocker. SQLite нагрузка на реальном
трафике требует review. Готовность dependency audit локальная; GitHub Actions
должна подтвердить её на опубликованной ветке. Headless viewport/keyboard
симуляции дополняют независимую ручную приёмку, которая остаётся NOT RUN.
Решение COUnT о закрытии Wave 3.1, merge и релизе пока не получено.

# Wave 3.1 — COUnT: frontend и FINAL-FIX

18.12.2026. Продолжение сохранённого diff, без начала разработки заново.
Статус: доступные локальные gates PASS; готово к рассмотрению PR, но публикация
не разрешена и живая Wave 3.1 integration BLOCKED API Артуша. Волна не закрыта.

## История и конфигурация

Ветка `feature/count-wave31-content-contract`; исходный HEAD
`4ac2073af137dcf1c535960fdde9b1465c1d68d2`, база и свежий origin/dev
`769fd70effb10128989d186791fa633d188240fe` (fetch выполнен, upstream не изменился).
Конфликтов нет. Исходные коммиты/авторство сохранены; backend не изменялся.
Исполнитель Codex, без делегирования. По доступной конфигурации координатор явно
запросил `gpt-6.1-sol`; отдельного runtime model-поля task не получает и не
выдаёт своё утверждение за независимую проверку. Новое поручение COUnT отменило
прежнее требование независимо доказать исключительно Sol. После первоначального
отказа auto-review прочитаны новые сообщения владельца через user_message_read;
единственный повтор с новым релевантным свидетельством разрешён. Отказы не обходились.
Новые запуски/модели и агенты не назначались.

## Что изменено

- ProgressStatus перенесён из начала страницы под результат проверки в code-zone.
  Состояния/кнопки не скрыты и доступны клавиатурой; старый основной путь
  theory→editor→check сохранён. Viewports/assertions/security gate не менялись.
- Feedback attempts допускает только criterion IDs из capability конкретной
  mission/version; неподдерживаемые миссии не получают POST через этот клиент.
- Доступный next_mission_id отображается ссылкой только после повторного GET
  progress с available/completed; одновременно не показывается «готовится».
- GET progress — same-origin/no-store, без неявного создания гостя. Сессия
  создаётся явной CSRF-кнопкой. Нет client passed/reward/actor ID, localStorage
  прогресса, source code persistence или runtime mock API.
- Неопределённый результат POST повторяется с теми же immutable body/key в
  пределах 24 часов; редактирование отменяет устаревший UI, но не обещает
  отмену server commit. Новый гость сбрасывает старую попытку. На reload
  восстанавливается только серверный progress. При progress404 legacy check
  явно подписан как проверка без сохранения; сеть/503 не включают fallback.
- TASK отражает готовую независимую frontend-часть и отдельно backend-зависимость.
- Контракт: минимальный самостоятельный MissionCompletion, nullable Attempt
  с SET_NULL, purge Attempt через 90 суток. Удаление Attempt не удаляет зачёт
  живого владельца; retention гостя остаётся отдельным ограничением. Не хранить
  code/digest/IP/feedback в Completion, не дублировать UUID удалённого Attempt.
  Уникальность actor+mission+version, provenance и completed_at сохраняются.
- html-03 уточняет сохранение порядка строк без противоречия семантике ul.
  html-02/03 payloads проходят публичную схему; публикация/capabilities не включены.
- Handoff и тест-векторы retention/concurrency/rollback/provenance находятся
  в каноническом контракте и docs/learning/wave-3.1/README.md.

## Изменённые файлы относительно исходного HEAD

ARCHITECTURE.md; README.md; TASK.md;
docs/learning/wave-3.1/README.md; docs/learning/wave-3.1/html-03-v1.json;
docs/planning/wave-3.1-progress-contract.md; этот отчёт;
frontend/src/pages/MissionPage.jsx; frontend/src/components/ProgressStatus.jsx;
frontend/src/hooks/useProgress.js; frontend/src/services/progressApi.js;
frontend/tests/content-wave31.test.mjs; frontend/tests/progress.test.mjs;
frontend/tests/progress-browser.mjs.

## Реально выполненная финальная регрессия

Команды выполнялись из корня, кроме помеченных frontend/backend.

| Команда | Результат |
| --- | --- |
| git fetch origin dev | PASS, upstream остался 769fd70 |
| npm test (frontend) | PASS 62/62, 0 skipped |
| npm run build (frontend) | PASS, Vite 7.3.8, 78 modules, JS 316.06 kB/gzip 99.08 kB |
| npm audit --audit-level=low (frontend) | PASS, 0 vulnerabilities |
| DJANGO_DEBUG=1 .venv/bin/python manage.py check (backend) | PASS, 0 issues |
| DJANGO_DEBUG=1 .venv/bin/python manage.py makemigrations --check --dry-run (backend) | PASS, No changes detected |
| DJANGO_DEBUG=1 .venv/bin/python manage.py test (backend) | PASS 61/61, disposable DB destroyed |
| backend/.venv/bin/python -m pip check | PASS |
| backend/.venv/bin/python tools/audit_python.py | PASS, все 8 distributions без известных advisories |
| backend/.venv/bin/python tools/check_production.py | PASS, W005/W021 DEFERRED по прежней domain policy |
| backend/.venv/bin/python tools/check_learning_upgrade.py | PASS, disposable upgrade/dry-run/seed twice, IDs сохранены |
| node tools/sync-learning-fixture.mjs --check | PASS |
| WAVE2_CHROMIUM_PATH=/tmp/chromium node tests/progress-browser.mjs (frontend) | PASS, Chromium 158.0.8127.0, test-only API |
| WAVE2_CHROMIUM_PATH=/tmp/chromium WAVE21_CHROMIUM_PATH=/tmp/chromium backend/.venv/bin/python tools/run_security_gate.py --python /tmp/easy-learn-count-python --wave21 | PASS, все дочерние gates |
| git diff --check | PASS |

Browser mock integration: keyboard guest start, CSRF, потерянный ответ и точный
retry, новый ключ после смены гостя, server reload без восстановления кода,
locked/expired/offline/retry/legacy404, непротиворечивый next. Это проверка
frontend с изолированными mocks, а не реализация/приёмка backend.

Security gate: пустой sandbox/CSP/opaque origin, DOM/cookie/storage isolation,
никаких внешних ресурсов/active code, CSRF/foreign Origin, feedback escaping,
stale/cancel, ошибки/лимиты, fixtures — PASS. Wave 2.1 art/theme/mobile menu/
шесть ширин — PASS. Wave 3.0 UX — PASS на прежних 1366x680, 1920x992, 390x700;
низ кнопки 636.921875 / 639.078125 / 680.78125 px соответственно; editor 79.1875 px.
HTTP via Vite: valid solution/targeted feedback PASS; concurrent rate limiting
{200: 3, 429: 17}, fail-closed — PASS.

При подключении отсутствовали временные /tmp Chromium/wrapper и Python runtime: первые
попытки backend/browser FAIL до тестов. Восстановлены `uv python install 3.14`
(Python 3.14.11) и существующий локальный @sparticuz/chromium; wrapper только
exec абсолютного venv python, поскольку runner Path.resolve снимает venv symlink.
Код gate не менялся. Ошибка root-relative пути при расширении browser test
не изменила файл, затем исправлена и затронутый тест PASS. Предыдущая загрузка
Chromium CDN403 не повторялась: использован рабочий локальный browser.
Полные stdout/stderr финальных команд сохранены отдельным validation log.

## Незакрытые зависимости и границы готовности

Артуш реализует guest/Attempt/Completion/idempotency/progress endpoints,
модели/миграции/constraints, проверку ownership/version/CSRF/Origin/unlock,
атомарную запись и rollback, retention worker, validators и безопасную
публикацию html-02/03. Тесты: 20 конкурентных повторов, другой body→409,
24h/90d границы, SET_NULL без потери provenance/progress, purge/POST гонки,
истёкший/чужой гость и fail-closed запись. Нужны независимое security review
и ручной трёхмиссионный путь на реальных устройствах.

NOT RUN: live E2E нового API (его нет), реальные mobile keyboard/устройства,
новичок, Edge/Firefox и независимое командное ревью. TLS/proxy, backups/restore,
retention supervisor, Windows ACL и SQLite production load требуют deployment evidence.
Все доступные запрошенные локальные gates PASS, но они не закрывают Wave 3.1
или ворота Wave 3.2. Push/PR/merge/deploy/main запрещены текущим поручением.

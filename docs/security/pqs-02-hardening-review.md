# PQS-02 — Security Hardening Review

Дата: 03.12.2026. Проект Easy-Learn. Ветка feature/pqs-02-security-hardening.
Проверены локальный HEAD и полученный origin/dev: оба совпадали с PQS-01
`d47e2c77f2b86b1af249aadda05c944718b7ea21`. Рабочее дерево было чистым;
изменений после аудита не было. Чужие изменения не сбрасывались.

## Результат F-01–F-07

- F-01 PASS локально: runtime closure зафиксирован universal-wheel SHA-256,
  отдельный lock pip 26.3; текущие версии не обновлялись. Чистая установка в новом
  venv, pip check, PyPI+OSV advisories и отклонение неверного hash проверены.
- F-02 PASS статически: официальные refs Actions разрешены через GitHub API,
  commit objects проверены (verification.verified=true), полные SHA закреплены.
  contents:read сохранён; persist-credentials=false; shared dependency/browser caches
  отсутствуют; workflow не получает production secrets и не использует pull_request_target.
- F-03 PASS локально: Chromium gate встроен отдельным CI job; production checker
  использует одноразовый synthetic key и реальные production settings. W005/W021
  явно DEFERRED, а не SILENCED. Hosted Linux CI также PASS.
- F-04 PASS код/тесты: cleanup на каждом check и отдельный watch без трафика,
  условное удаление, CAS и fail-closed 429; retention/SLA и supervisor описаны.
  Production scheduler activation/monitoring — BLOCKED до выбора инфраструктуры.
- F-05 PASS: 9 исходных font files, обе OFL-лицензии и provenance локальны.
  Families/weights/layout CSS не менялись; Chromium загрузил локальные шрифты,
  сторонних запросов на проверенной странице нет. Pixel-perfect human approval — NOT RUN.
- F-06 PASS локально: безопасный генератор нового secret file без печати/перезаписи,
  production checks очевидно слабых ключей, JSON fallbacks и regression tests
  сохранения authenticated session. Реальные секреты не читались/не менялись.
- F-07 PASS: AGENTS, CBOM, PQC roadmap, operations и этот отчёт добавлены.

## Проверки 03.12.2026

| Проверка | Статус | Наблюдение |
| --- | --- | --- |
| Frontend tests | PASS | 50/50, включая fonts hashes/licenses |
| Production build | PASS | Vite 7.3.8; 73 transformed modules |
| Django tests | PASS | 54/54 в рабочем и отдельно в чистом hash-locked venv |
| Django check | PASS | Нет findings |
| Migration drift | PASS | No changes detected; новых миграций нет |
| Production settings | PASS с DEFERRED | Только W005/W021 domain policy |
| Hash-locked install + pip check | PASS | Чистый отдельный venv; no broken requirements |
| Неверный SHA-256 | PASS | pip отказал; dry-run, ничего не установлено |
| npm audit --audit-level=low | PASS | 0 vulnerabilities, 121 dependencies |
| Python advisories PyPI + OSV | PASS | 8 Windows runtime packages + pip, активных findings нет |
| Rate limiter/retention | PASS | Boundary/idle/watch/IPv4-mapped/renewal/DB failure tests |
| Конкурентные requests | PASS | 16 threads, не больше 10 grants; stored count совпадает |
| Chromium security gate | PASS | Локально 151.0.7922.34; Linux CI 159.0.8154.6 |
| Wave 2.1 regression | PASS | Routes, art, theme persistence, menu, 6 viewports |
| Edge/Firefox, physical devices | NOT RUN | Не являются частью этого локального Chromium запуска |
| Production TLS, KMS, backups, retention supervisor | BLOCKED | Deployment не выбран/не предоставлен |
| Hosted GitHub Actions | PASS | Frontend, Backend, Chromium security/Wave 2.1 jobs |

PR: https://github.com/artushbagratunyan/easy-learn/pull/31 (base dev).
Hosted evidence для code commit e855ba1ca3db705bd68459f69b3b0363ef17d9b5:
https://github.com/artushbagratunyan/easy-learn/actions/runs/47147611768
Все три jobs завершились success. На Linux также выполнены 50 frontend tests,
54 Django tests, чистые установки, build, audits и оба browser gate.

Gate использовал временную БД с seed, loopback Django и API/fixture Vite,
остановил только собственные серверы. Пользовательская БД не заменялась.
Включены реальные CSP/sandbox opaque origin, запрет parent DOM/cookie/storage,
unsafe markup/network, popup/form/top navigation, CSRF POST/foreign Origin,
недоверенный feedback, stale result, 429/network UI и fixture boundaries.

В ходе разработки: первый rotation test вызвал get_user после завершения response
и не обработал обновлённый cookie; исправлен тест на настоящий admin request.
Первый Wave 2.1 запуск не нашёл ожидаемый browser binary; повторён с явным путём
к установленному Chromium. Первый hosted workflow был FAIL на YAML parsing:
команды с --only-binary=:all: требовали кавычек; исправлено отдельным commit.
Эти первые запуски были FAIL, финальные прогоны PASS.

## Security regression относительно Wave 2.1

previewHtml.js, HtmlPreview.jsx, checkApi.js, html_check.py, Vite Origin handling,
API schema/permissions и learner execution architecture не менялись.
Не ослаблены CSP, CSRF, Origin checks, sandbox и limits 32/64 KiB.
Frontend manifests/lock, artwork и layout не менялись. Native Django crypto
сохранена; ML-KEM/ML-DSA и PQ-TLS не внедрялись.

## Изменённые файлы

- .github/workflows/ci.yml; AGENTS.md; README.md; SECURITY.md; backend/.env.example.
- backend/requirements.txt, requirements.in, requirements.lock, requirements-ci.lock.
- backend/config/settings.py, tests.py, test_secret_settings.py, test_dependency_audit.py.
- backend/apps/learning/check_rate.py, test_hardening.py,
  management/commands/purge_check_rates.py.
- frontend/src/styles/global.css; frontend/tests/fonts.test.mjs.
- frontend/public/fonts/: fonts.css, SOURCES.json, manrope-OFL.txt,
  spacegrotesk-OFL.txt и 9 исходных TTF files.
- tools/audit_python.py, check_production.py, generate_django_secret.py,
  run_security_gate.py, wave2_playwright_gate.mjs.
- deploy/easy-learn-retention.service (не активированный production template).
- docs/security/crypto-inventory.md, pqc-roadmap.md, pqs-02-operations.md,
  pqs-02-hardening-review.md.

## Остаточные риски / release boundary

Техническая готовность локальной feature не означает готовность публичного release.
Требуются реальный production HTTPS/proxy review, проверка секретов оператором,
retention worker supervision и контроль SLA, ACL/storage/backup/restore policy,
SQLite load tests и отложенная browser/device приёмка. Без worker очистка при
полном отсутствии трафика не обеспечивается. SQLite DELETE не стирает старые
страницы/снимки физически. Gate на 16 threads не заменяет production load testing.
Checks длины/разнообразия ключа не доказывают его entropy. Старый fallback должен
иметь ограниченный срок и не сохраняться при компрометации.

Hash lock и advisory checks не доказывают отсутствие неизвестных уязвимостей.
OSV/PyPI unavailable/error/pagination дают failure, не ложный PASS.
GitHub-hosted runner image, Node/Python patch delivery и внешние registries
остаются supply-chain boundaries. Actions pins требуют планового пересмотра.
Runner сообщил о deprecation Node 20 внутри сохранённых majors Actions и запуске
их на Node 24. Все jobs прошли; переход на новые majors требует отдельной проверки.

План эксплуатации/rollback: pqs-02-operations.md. Миграций/смены auth architecture
нет. Работа предназначена для PR в dev; merge в dev/main не выполняется.

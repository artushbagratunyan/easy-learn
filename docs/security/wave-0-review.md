# Wave 0 — базовый security review

29.11.2026, COUnT. Проверенная кодовая ревизия: `8f87e65` (PR #4).
Последующие изменения отчётов не расширяют проверенный функционал.
Это review текущего каркаса, не полный аудит будущего учебного продукта.

## Проверенная поверхность

React: `/`, `/worlds`, четыре `/worlds/:slug`, recovery/404. Django:
read-only `/api/health/`, встроенный admin, middleware и settings.
API каталога, submit/check, пользовательские аккаунты, сохранение кода,
preview, validator и runner отсутствуют. Threat model этих функций остаётся
обязательным до реализации/публичного запуска.

## Находки и исправления

- `pip 26.1.1` в локальном backend/.venv: PyPI сообщил
  CVE-2026-8643 (PYSEC-2026-196) и CVE-2026-13346 (PYSEC-2026-3721).
  Это установщик разработки, не endpoint приложения. Обновлён **только pip
  в проектном venv до 26.3**; runtime-зависимости массово не менялись.
  Повторная проверка всех шести установленных distributions — без известных
  активных advisories. CI также обновляет pip перед установкой requirements.
- Health раньше отвечал на произвольные методы, хотя описан как GET.
  Ограничен GET/HEAD; POST/PUT/PATCH/DELETE дают 405. Это уточнение
  read-only контракта, не обнаруженная возможность записи в БД.
- В production settings отсутствовали HTTPS redirect и HSTS. Теперь
  при DEBUG=0 включены redirect и годовой HSTS; обязательный секрет,
  secure cookies, nosniff и X-Frame-Options сохранены.
- Loopback Vite препятствовал LAN-проверке; добавлен явный opt-in `dev:lan`
  и proxy с changeOrigin, без wildcard hosts/CORS или отключения CSRF.
  Это исправление доступности dev-среды, не доказательство исправления
  единственной причины исходного iPhone-сбоя.

## Выполненные проверки

- `npm audit` (все зависимости): **0 vulnerabilities**, 119 dependency entries
  в отчёте реестра; production build и npm ci проходят.
- `tools/audit_python.py`: PyPI JSON advisories для asgiref 3.13.0,
  Django 5.2.19, DRF 3.18.3, pip 26.3, sqlparse 0.6.1, tzdata 2026.6 —
  без активных известных находок. Проверка падает при недоступном реестре,
  а не объявляет сетевую ошибку безопасным результатом. Это ограниченная
  проверка базы PyPI, не полный SCA/аудит исходников зависимостей.
- Статический просмотр frontend/backend: нет доверенной вставки ученического
  HTML, eval/new Function, исполнения присланного Python, raw SQL или
  csrf_exempt. Subprocess используется только тестами для импорта settings
  с фиксированными строками; пользовательский ввод там отсутствует.
- CSRF middleware, session auth, server-side host allowlist, password validators
  и JSON-only DRF renderer сохранены. Проверки object-level access и лимитов
  будущего submit сейчас невозможны: таких функций нет.
- Сигнатурный поиск отслеживаемых/предлагаемых файлов не обнаружил приватных
  ключей и известных форматов GitHub/AWS-токенов. Это не доказательство
  отсутствия любых секретов. `.env.example` содержит только образец.
- Git не содержит БД, .venv, node_modules, dist и .make. `git check-ignore`
  подтвердил исключения; локальная пользовательская БД не заменялась.
- 6 Django tests проверяют health/methods/headers, отсутствие каталога/trace,
  host validation, обязательность production secret и HTTPS defaults.
  8 frontend tests проверяют реальный SSR-рендер маршрутов, recovery,
  недоверенный URL и согласованность manifest/lock; браузерный XSS-audit
  этим не заменяется.
- Host-side HTTP: loopback и LAN frontend/proxy health 200; неизвестный Host
  403; внешнему Origin нет Access-Control-Allow-Origin. Все временные серверы
  остановлены; Firewall не менялся. Физические устройства не тестировались.

## Открытые ограничения

`manage.py check --deploy` с DEBUG=0 и одноразовым тестовым ключом:
**security.W005** (HSTS include subdomains) и **security.W021** (preload).
Не скрыты и не выключены через SILENCED_SYSTEM_CHECKS. Включать эти параметры
без подтверждения HTTPS всех реальных доменов нельзя. Это deployment policy,
не блокер внутреннего Wave 0 milestone; перед публичным релизом нужен review.

Браузерная автоматизация завершилась ошибкой политики инструмента:
`browser URL policy enforcement is not yet supported for the current Windows browser`.
Визуальная проверка и browser-runtime/security проверка не заявляются.
iPhone BLOCKED, Android PENDING; индивидуальные Chrome/Firefox/Edge прогоны
не подтверждены. Продолжение — Issue #11.

Branch Protection отсутствует, admin rights нет; по явному решению пользователя
это необязательное улучшение, не security blocker Wave 0 (Issue #12).
Документированный PR/merge workflow соблюдён.

## Вывод и будущий gate

После указанных исправлений **блокирующих подтверждённых находок в проверенной
поверхности каркаса не обнаружено**. Это не гарантия безопасности будущего
продукта. XSS/SQLi/CSRF, object authorization, CSP/sandbox/postMessage,
request/rate limits, секреты/зависимости, production и SQLite review, а также
изоляция Python с CPU/RAM/time/network/filesystem limits обязательны по
[SECURITY.md](../../SECURITY.md). Полный аудит — Issue #9; публичный release
не разрешён этим review.

Официальные рекомендации, использованные при review:
[Vite server options](https://vite.dev/config/server-options),
[Django deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/).

# Easy Learn

Образовательное приключение по HTML, CSS, JavaScript и Python. Внешний вид опирается на Figma Make **Build Coding Adventure**; исходники макета не задают архитектуру приложения.

## Состояние проекта

**FINAL-03 — HTML Island 7/7.** Утверждённые HTML-04–07 реализованы;
после явной публикации общий runtime — **10/29**, остальные треки ещё не завершены.
[Отчёт и проверки](docs/final-sprint/10-html-island-implementation.md).
Публикация после старых seed/Wave31/intro: `manage.py publish_html_island --dry-run`,
затем `manage.py publish_html_island`. Команда транзакционна и не заменяет старые записи.
Для отдельного полного пилота: `.\.venv\Scripts\python.exe tools/run_pilot.py --html-island`.
Он использует новую `.wave30-qa/final03/full-html-human`, сохраняя обе прежние базы/ключи.
Ручная PC/physical Android приёмка текущей фазы: **NOT RUN (owner-deferred)**;
повторно не запрашивается и не считается PASS.
Работа ведётся в существующих `feature/final-sprint-03` / Draft PR #42; merge не выполняется.

**История FINAL-02 — приёмка пилота и утверждённые контракты.** PR #40 слит в dev по
отдельному разрешению COUnT; runtime остаётся 6/29. Локальный показ:
`.\.venv\Scripts\python.exe tools/run_pilot.py` (Ctrl+C останавливает его серверы).
Физический Android и независимая понятность не подтверждаются автоматикой.
[Приёмка/команды/форма дефектов](docs/final-sprint/05-pilot-acceptance.md) ·
[контракт 29 миссий](docs/final-sprint/06-content-contract.md) ·
[утверждённый HTML-04](docs/final-sprint/07-html-04-specification.md) ·
[два объёма поставки](docs/final-sprint/08-release-scope.md).
28.12.2026 COUnT подтвердил PC/физический Android PASS и явно утвердил C-01–C-04:
вводные цели, последовательность 29, ограниченный HTML-04 preview/CC0 и вариант A.
На момент FINAL-02 HTML-04 не была реализована. [Задание FINAL-03](docs/final-sprint/09-final-03-task.md).
FINAL-02 впоследствии интегрирован в dev (`7b5156a`); deployment/release не разрешены.

**Актуальный срез FINAL-01 (27.12.2026).** На исходном `8bc43c3` ветки
`main`, `dev` и `feature/presentation-v1` совпадают. Есть шесть проверяемых
runtime-миссий: HTML-01/02/03 и вводные CSS-01/JavaScript-01/Python-01.
Это гостевой пилот; 23 из 29 миссий ещё не реализованы, аккаунтов и наград нет.
Presentation V1 уже интегрирована. Ниже сохранены исторические статусы волн;
актуальные факты, ограничения и следующие этапы — в
[аудите FINAL-01](docs/final-sprint/01-repository-audit.md),
[матрице 29 миссий](docs/final-sprint/02-mission-readiness-matrix.md),
[roadmap](docs/final-sprint/03-release-roadmap.md) и
[отчёте проверок](docs/final-sprint/04-validation-report.md).
Wave 3.1 не закрыта без независимой приёмки, публичный релиз не разрешён.

**Wave 3.1 — серверный прогресс, техническая поставка на ревью.**
Гостевые сессии, Attempt/Completion, версионный unlock, валидаторы html-02/03
и команда публикации интегрированы в `dev`. На одноразовой SQLite проверены
публикация HTML-02/03, последовательное открытие миссий и сохранение серверного
прогресса после перезагрузки. Это не означает публикацию в staging/production.
Chromium CI исходного SHA подтверждён в FINAL-01; независимая ручная приёмка
и решение COUnT о следующем merge остаются отдельными этапами.
[Отчёт QA](docs/wave-3.1-integration-qa.md) · [Эксплуатация и retention](docs/security/wave-3.1-operations.md).

**Wave 3.0 — Learning Reset: Completed, внутренний milestone (09.12.2026).**
COUnT подтвердил визуальную приёмку обновлённой html-01 без блокирующих замечаний;
поставка в `dev` — через [PR #32](https://github.com/artushbagratunyan/easy-learn/pull/32)
с сохранением коммитов и проверкой CI. Прохождение абсолютным новичком и
физические устройства остаются NOT RUN. Для следующей волны был подготовлен контракт и контент.
Первая миссия
`html-01` v2 «Первые слова»: заменить div на p вокруг готового приветствия.
Только один HTML-фрагмент, короткая теория и постепенные подсказки. Остальные
шесть HTML-миссий — [спецификации](docs/learning/html-island-wave-3.md), не готовые задания.
В составе Wave 3.0 прогресс, аккаунты и награды отсутствовали. [Итог и проверки](docs/wave-3.0-final-report.md),
[Figma inventory](docs/design/figma-feature-inventory.md),
[контракт Wave 3.1](docs/planning/wave-3.1-progress-contract.md).

После замечаний ручной приёмки первая миссия получила короткую наглядную теорию,
компактный редактор, check на первом экране и заметное игровое завершение.
[UX-доработка и повторный сценарий](docs/wave-3.0-ux-review.md).

**Wave 2.1 — Completed.** Восстановлен визуальный дизайн Figma Make: боковая навигация, карта миров, исходные иллюстрации, Dark/Light темы и трёхзонная миссия. Функции Wave 2 и серверная проверка сохранены. COUnT одобрил визуальный дизайн 02.12.2026 без замечаний, блокирующих merge; [PR #29](https://github.com/artushbagratunyan/easy-learn/pull/29) вошёл в `dev` merge-коммитом. Firefox и физические устройства остаются отложенными до публичного стабильного релиза; это завершение волны не является публичным релизом. Подробности — в [отчёте Wave 2.1](docs/wave-2.1-design-report.md).

Wave 1 закрыта решением COUnT как внутренний технический milestone. React + Vite на JavaScript показывает путь Landing → World → Mini Course → Mission. Django + DRF/SQLite предоставляет health и пять read-only endpoints каталога по контракту 0.1. Опубликованы четыре мира, урок `html-foundations` и миссия `html-01`; остальные 28 миссий остаются планом. В Wave 2 для `html-01` реализованы HTML-редактор, изолированный preview и серверная проверка. Для независимой frontend-разработки есть явный fixture-режим без проверки. Аккаунты и прогресс не реализованы. Browser security gate пройден в headless Chromium; физические устройства и оставшиеся браузеры по решению COUnT проверяются до публичного стабильного релиза. Итог — в [отчёте Wave 2](docs/wave-2-final-report.md).

## Историческая организация работ — 18.12.2026

- **Активная интеграция — `dev`.** Wave 3.0 завершена как внутренний milestone и интегрирована в `dev`; `main` остаётся на Wave 2.1. PR `dev → main` не разрешён автоматически.
- **Wave 3.1:** серверный Progress Engine, сохранение Attempt/Completion и прогресса после перезагрузки, публикация `html-02` и `html-03`. Контракт **согласован COUnT по предложениям Артуша**; [материалы html-02/03](docs/learning/wave-3.1/README.md) утверждены. Backend и миграции выполняет Артуш. Интеграция в `dev` подтверждена, независимая ручная приёмка ещё открыта; retention сохраняет минимальный Completion при удалении Attempt через 90 дней (nullable Attempt/SET_NULL).
- **Ответственность:** COUnT (`count-rzy`) — руководство, frontend, архитектура, безопасность, а с Wave 3.1 также **весь новый учебный контент, сценарии, UX-тексты, подсказки, рубрики и дизайн-спецификации**, ранее запланированные для Айка. Артуш (`artushbagratunyan`) — Django/API/данные и независимые ручные проверки. Старые коммиты и авторство Айка **не переписываются**.
- **SEC-03:** аудит CI обнаружил GHSA в зафиксированном Django 5.2.19. До интеграции патча Django 5.2.20 и успешного удалённого Backend CI security gate считается **открытым**. Не выключать аудит и не считать локальные тесты заменой GitHub Actions.
- [Распределение задач и волны](TASK.md) · [Контракт Wave 3.1](docs/planning/wave-3.1-progress-contract.md) · [Спецификации HTML](docs/learning/html-island-wave-3.md).

## Локальный запуск

Нужны Node.js 24 с npm и Python 3.14. `backend/requirements.txt` устанавливает
точный runtime lock с SHA-256; политика прямых зависимостей — в `requirements.in`.

На чистом компьютере сначала получите актуальную интеграционную ветку:

```powershell
git clone https://github.com/artushbagratunyan/easy-learn.git
cd easy-learn
git switch dev
```

В первом терминале PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --require-hashes -r requirements-ci.lock
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DJANGO_DEBUG = '1'
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_learning_catalog
.\.venv\Scripts\python.exe manage.py publish_wave31
.\.venv\Scripts\python.exe manage.py publish_intro_missions --dry-run
.\.venv\Scripts\python.exe manage.py publish_intro_missions
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Проверка API: `/api/health/` возвращает `{"status":"ok"}`, `/api/tracks/` — четыре мира. Повторный seed безопасен и не перезаписывает несовпадающие записи. При `DJANGO_DEBUG=1` используется только локальный временный ключ. Для любого другого режима задайте `DJANGO_SECRET_KEY` и `DJANGO_ALLOWED_HOSTS`; пример переменных есть в `backend/.env.example`. Файл `.env` не читается автоматически.

Для существующей БД с прежней html-01: сначала остановите свои API/retention
процессы и сделайте проверенную резервную копию. Миграция `learning.0003` добавляет
`content_version=1`, не переписывает учебные записи. После `migrate` выполните из backend:

```powershell
.\.venv\Scripts\python.exe manage.py update_learning_content --from-version 1 --dry-run
.\.venv\Scripts\python.exe manage.py update_learning_content --from-version 1
.\.venv\Scripts\python.exe manage.py seed_learning_catalog
.\.venv\Scripts\python.exe manage.py publish_wave31 --dry-run
.\.venv\Scripts\python.exe manage.py publish_wave31
```

Команда обновляет только точно совпадающий опубликованный v1 путь до v2,
транзакционно, сохраняя PK. Изменённый контент или private rules вызывают отказ;
не удаляйте БД и не обходите отказ force seed. Повтор upgrade после успеха
отклоняется; обычный seed повторяем. Старую версию нельзя проверить новым
валидатором. В этой работе миграция/upgrade проверены только на одноразовых БД;
пользовательская БД не мигрировалась. Для rollback восстановите согласованную
пару старого кода и backup в отдельную БД при остановленных сервисах, без замены
живой SQLite. Файлы backup не добавлять в Git.

Во втором терминале:

```powershell
cd frontend
npm ci
npm run dev
```

Откройте адрес, который напечатает Vite (обычно `http://127.0.0.1:5173/`). Vite направляет запросы `/api` на Django. `npm run build` собирает фронтенд в `frontend/dist/`.

### Источник учебных данных

По умолчанию `npm run dev`, `npm run dev:lan`, build и preview используют
реальный same-origin API. Если Django недоступен, учебные страницы показывают
ошибку загрузки с повторной попыткой. Автоматического перехода на fixtures нет.

Для frontend-разработки без backend запустите из `frontend/`:

```powershell
npm run dev:fixtures
```

Вверху появится постоянная подпись «Демонстрационные данные Wave 0».
Сценарий: `/` → `/worlds/html` →
`/worlds/html/lessons/html-foundations` → `/missions/html-01`.
Fixtures содержат четыре существующих мира, один HTML-урок и только html-01 v2
из задания Learning Reset. Исходный материал Hayk сохранён в исторических документах.
Остальные миры показывают пустые состояния;
семь миссий каждого мира — план, а не семь готовых описаний. Детальная final-01
пока не утверждена; её UI поддерживает API с четырьмя related_tracks без пятого мира.

`npm run dev:fixtures:lan` включает тот же явный dev-режим для доверенной LAN;
правила Firewall и приватной сети ниже сохраняются. Production build всегда
использует API; `npm run build -- --mode fixtures` намеренно отклоняется.
Fixtures не включаются незаметно при недоступности API и исключены из обычной сборки.

HTML-примеры и стартовый код отображаются как текст. На `html-01` редактор и
изолированный preview доступны также в fixture-режиме; кнопка серверной
проверки отключена. В обычном API-режиме код проверяется только по нажатию
«Проверить решение» и не сохраняется между обновлениями страницы.

Для повторения браузерного gate запустите Django на `127.0.0.1:8000`, API Vite
командой `npm run dev -- --port 5174 --strictPort` и fixture Vite командой
`npm run dev:fixtures -- --port 5175 --strictPort` из `frontend/`. После `npm ci`
установите Chromium командой `npx playwright install chromium` и выполните из
корня `node tools/wave2_playwright_gate.mjs`. При уже установленном Chromium
можно задать `WAVE2_CHROMIUM_PATH` вместо загрузки. Скрипт включает проверки
реального iframe, CSP, сети, CSRF и интерфейса; Edge и Firefox проверяются при
возможности запуска. Физические устройства этим не проверяются.

Для проверки маршрутов, иллюстраций, темы, мобильного меню и шести размеров
экрана при работающих Django и API Vite на порту 5174 выполните из корня
`node tools/wave21_browser_check.mjs`. При установленном Chrome задайте
`WAVE21_CHROMIUM_PATH` на путь к `chrome.exe`.

Полная повторяемая проверка FINAL-01: `python tools/run_security_gate.py --final-sprint`.
Она создаёт одноразовую SQLite, запускает собственные серверы, проходит прежние
security/HTTP gates, публикует вводные миссии и проверяет Presentation V1 и
шесть миссий в доступных Chromium/Firefox/Edge. При необходимости задайте
`WAVE2_CHROMIUM_PATH` и `WAVE21_CHROMIUM_PATH`. Недоступные дополнительные
браузеры получают BLOCKED, проверки физического устройства этим не заменяются.
Для Edge в другом каталоге задайте `FINAL_SPRINT_EDGE_PATH` на `msedge.exe`;
для Firefox доступен `FINAL_SPRINT_FIREFOX_PATH`. Найденный и прошедший сценарий
браузер получает PASS, отсутствующий или не запустившийся — BLOCKED.
Локальные результаты и screenshots: `.wave30-qa/final-sprint/` (не коммитятся).

## Проверка телефона и планшета в LAN

По умолчанию `npm run dev` доступен только на этом ПК. Для временной проверки
из **одной доверенной частной сети** оставьте Django на `127.0.0.1:8000`, а
во frontend выполните `npm run dev:lan`. Команда явно включает LAN и фиксирует
порт 5173; если он занят, завершите свой предыдущий Vite или выберите другой
порт явно, затем укажите его в URL. Не завершайте чужие процессы.

В PowerShell выполните `ipconfig` и найдите IPv4 активного Wi-Fi/Ethernet
адаптера (например, `192.168.1.20`, не VPN/виртуального адаптера). На телефоне
в той же сети откройте `http://192.168.1.20:5173/`, затем
`http://192.168.1.20:5173/api/health/`. Относительные запросы `/api` проходят
через Vite; `changeOrigin` меняет Host для Django на loopback, поэтому
расширять `DJANGO_ALLOWED_HOSTS` не нужно. Это не отключает CSRF и не делает
будущие изменяющие запросы автоматически доверенными.

Firewall оставьте включённым. Если он блокирует проверку, разрешите только
нужный Node/порт 5173 для частной сети и при необходимости ограничьте правило
локальной подсетью средствами Windows; после теста закройте Vite/удалите
временное правило. Не используйте публичный Wi-Fi, проброс портов, публичные
туннели и `allowedHosts: true`. При сбое проверьте IPv4, профиль сети, client
isolation роутера, VPN и firewall, сохранив фактическую ошибку.

Техническая LAN-проверка не заменяет физическую: iPhone остаётся **BLOCKED**,
Android tablet — **PENDING** по [матрице](docs/device-browser-matrix.md).

## Проверки интеграции

Frontend: `npm ci`, `npm test`, `npm run build`, `npm audit`.
Frontend tests включают исходные 8, API/fixtures, состояния страниц,
безопасный вывод HTML, отмену запросов и историю роутера в памяти.
Они не заменяют реальные браузерные и физические проверки.
Backend (при `DJANGO_DEBUG=1`): установка `requirements.txt`, `manage.py check`,
`manage.py makemigrations --check --dry-run`, `manage.py migrate --noinput`,
`manage.py seed_learning_catalog` (дважды), `manage.py test` из `backend/`.
Полный CI описан в `.github/workflows/ci.yml`.

PQS-02 добавляет production checks с одноразовыми синтетическими ключами:
`backend\.venv\Scripts\python.exe tools/check_production.py` из корня.
`security.W005/W021` показываются как отложенные решения по реальным доменам;
остальные deployment findings блокируют проверку. Это не проверка live TLS.

Изолированный browser gate: `backend\.venv\Scripts\python.exe tools/run_security_gate.py --wave21`.
Он создаёт временную БД, seed и собственные серверы; занятые порты 8000/5174/5175
вызывают отказ, чужие процессы не завершаются. Нужен установленный Playwright
Chromium; пути можно передать через `WAVE2_CHROMIUM_PATH` и `WAVE21_CHROMIUM_PATH`.

Перед production обязателен отдельный supervised процесс очистки IP:
из `backend/` — `.\.venv\Scripts\python.exe manage.py purge_check_rates --watch --interval 30`.
Период хранения, контроль работоспособности, генерация/ротация секретов и rollback:
[PQS-02 operations](docs/security/pqs-02-operations.md).
Текущая криптоинвентаризация: [CBOM](docs/security/crypto-inventory.md);
план PQC: [roadmap](docs/security/pqc-roadmap.md).

Целевой реестр: **7/7/7/7 + 1 итоговая = 29**. Seed создаёт `html-01/v2`,
`publish_wave31` добавляет `html-02/v1` и `html-03/v1` и главы мини-курса.
Для серверного прогресса доступны `POST /api/guest-session/`, `GET /api/progress/`
и `POST /api/challenges/{id}/attempts/`. `GET /api/csrf/` выдаёт CSRF token;
прежний `POST /api/challenges/html-01/check/` даёт анонимную обратную связь.
Для live HTTP-проверки через
Vite proxy при запущенных серверах выполните из корня
`python tools/check_wave2_http.py`.

Минимальный fixture создаётся из одного утверждённого источника. Из корня:
`node tools/sync-learning-fixture.mjs --check` проверяет актуальность;
`node tools/sync-learning-fixture.mjs` явно обновляет копию после согласованного
изменения `docs/learning/html-01-v2.json`. Не брать неинтегрированную ветку
контента автоматически. Тесты также проверяют соответствие источнику.

## Документы

- [План задач](TASK.md)
- [Архитектура](ARCHITECTURE.md)
- [Требования безопасности](SECURITY.md)
- [Исторический реестр и первая миссия Айка (Wave 0)](docs/learning/wave-0-content.md)
- [Единый API-контракт](docs/api-contract.md)
- [Решения и согласование](docs/wave-0-decisions.md)
- [Итоговый отчёт Wave 0](docs/wave-0-final-report.md)
- [Frontend Foundation Wave 1: реализация и ограничения](docs/wave-1-frontend-report.md)
- [Историческая UX-спецификация Айка, адаптированная к API 0.1](docs/learning/wave-1-ui-spec.md)
- [Итог интеграции Wave 1](docs/wave-1-final-report.md)
- [Security review Wave 1](docs/security/wave-1-review.md)
- [Визуальное восстановление Wave 2.1](docs/wave-2.1-design-report.md)
- [Security regression Wave 2.1](docs/security/wave-2.1-regression-review.md)

Файл `Build Coding Adventure.make`, если он находится в рабочей папке, — пользовательский экспорт дизайна. Он не является частью запускаемого приложения и не должен автоматически добавляться в коммиты.

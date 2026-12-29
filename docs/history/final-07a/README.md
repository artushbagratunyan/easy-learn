> Исторический снимок на e4cc25c (FINAL-07A). Ссылки внутри исходного текста относятся к прежнему расположению файла. Актуальные статусы находятся в основных документах и report35.

# Easy Learn

**Текущий этап — FINAL-07A: контракт подготовлен, ожидает утверждения владельца.**
База FINAL-06B `1f71d374165704b07d2e8ca457bfd1fe0fe21ba1`: hosted
[CI52574360437](https://github.com/artushbagratunyan/easy-learn/actions/runs/52574360437)
SUCCESS3/3. HTML/CSS/JavaScript/Python — по7/7; runtime **28/29**;
final-01 — **0/1 runtime**, документный proposal готов.
[Контракт FINAL-07A](docs/final-sprint/33-final-07a-contract.md) ·
[База, цепочка PR и проверки](docs/final-sprint/34-final-07a-checkpoint.md).
FINAL-07B не начат; новые validators/публикация/БД не менялись.
Manual/physical QA07 NOT RUN. Merge/deployment/Release не выполняются.

Все нижеследующие статусы прошлых этапов — исторические снимки;
при расхождениях текущий статус выше и checkpoint34 имеют приоритет.


**FINAL-06B: реализация завершена; окончательная автоматизированная приёмка требует зелёного CI на последнем HEAD PR47.**
Нормальная atomic publication в одноразовых БД подтверждает HTML7/CSS7/JavaScript7/Python7 и runtime28/29.
136Django,93frontend,312parser,1200differential,79native fixtures; все40quota evidence включены в CI.
[Итоговый отчёт](docs/final-sprint/32-final-06b-completion.md) · [Утверждённое правило избыточных квот](docs/final-sprint/31-final-06b-quota-rule-approval.md).
Рабочие БД не менялись. Manual/physical QA **NOT RUN**; merge/deployment/Release/FINAL-07 не выполняются.
Точный итог hosted CI — в [PR47](https://github.com/artushbagratunyan/easy-learn/pull/47); прежний зелёный SHA не считается финальным.

Ниже сохранены исторические контрольные точки, заменённые текущим статусом.

**Текущая работа — FINAL-06-PRE/A, архитектурная контрольная точка.**
[Ревью21](docs/final-sprint/21-final-06-independent-review.md),
[контракты Python02–07](docs/final-sprint/22-python-universe-contract.md),
[P-A threat model](docs/security/final-06-python-threat-model.md),
[проверки/сдача24](docs/final-sprint/24-final-06-checkpoint.md).
Новые миссии PROPOSED, реализация ждёт явного approval владельца.
Runtime **22/29**, Python **1/7**; цель06B —28/29 после approval.
Python01/v1 и существующий прогресс сохраняются. Ниже — история05B.

Образовательное приключение по HTML, CSS, JavaScript и Python. Внешний вид опирается на Figma Make **Build Coding Adventure**; исходники макета не задают архитектуру приложения.

## Состояние проекта — FINAL-05B, JavaScript City 7/7

J-A, точные [JS02–07 контракты](docs/final-sprint/17-javascript-city-contract.md)
и [threat model](docs/security/final-05-javascript-threat-model.md) явно утверждены
COUnT на HEAD30b96be. Реализованы bounded server AST interpreter, независимый
client preview и virtual DOM/events, **без исполнения произвольного JS**.
JS01/v1 и старый прогресс сохранены. После `publish_javascript_city --dry-run`
и `publish_javascript_city` (после прежних seed/Wave31/intro/HTML/CSS команд):
HTML7/CSS7/JS7/Python1, runtime **22/29 —75,9%**. Это feature prototype,
не deployment/main/dev. [Реализация/проверки/риски](docs/final-sprint/20-javascript-city-implementation.md)
· [Security review](docs/security/final-05-javascript-implementation-review.md).
Физическая приёмка NOT RUN; FINAL-06, merge, deployment и Release не выполняются.

## Историческая база — FINAL-04B

Это прототип, а не публичный production-релиз. [План подготовки инфраструктуры](docs/final-sprint/14-production-readiness-plan.md) перечисляет необходимые проверки без утверждения, что они проведены.

Утверждённый CSS Kingdom реализован: **CSS 7/7**, HTML 7/7; после явной
публикации общий каталог — **16/29**. Остальные 13 миссий ещё не реализованы.
[Итоговый отчёт и evidence](docs/final-sprint/13-css-kingdom-implementation.md) ·
[Security review](docs/security/final-04-css-implementation-review.md).
CSS-01/v1 и старые Completion сохраняются. Новые миссии проверяются сервером;
preview — фиксированный шаблон/stylesheet, ограниченный AST/IR, пустой sandbox.

После предыдущих seed/Wave31/intro/HTML команд: `manage.py publish_css_kingdom --dry-run`,
затем `manage.py publish_css_kingdom`. Dry-run и ошибки откатывают все изменения.
Отдельный будущий пилот: `.\.venv\Scripts\python.exe tools/run_pilot.py --css-kingdom`;
он выбирает новую базу FINAL-04B, не заменяя прежние. Preview проверяет SHA через
Web Crypto: нужен HTTPS или localhost; на plain LAN HTTP без Web Crypto —
безопасный placeholder, не ослабление CSP. Физические/ручные проверки —
**NOT RUN (owner-deferred)**, не PASS. Merge/release/deployment не выполняются.
Публичные reference/private_criteria не секретны и не являются anti-cheat.

## История — HTML Island milestone (28 декабря 2026)

**Внутренний стабильный milestone, НЕ публичный релиз.** Полностью реализован
первый учебный мир **HTML Island: 7/7**, с настоящей серверной проверкой
ответов, версионным прогрессом гостя, подсказками и безопасным preview.
Всего после публикации проверяемого контента **10/29 миссий**:
7 HTML + по одной вводной CSS, JavaScript и Python. Остальные **19 миссий**
всё ещё предстоит реализовать; аккаунтов, рейтинга и наград нет.
Основная цель — 29/29 — не изменена.

**FINAL-04A — CSS Kingdom contract (впоследствии APPROVED на HEAD16aa445).** Подготовлен
[один пакет утверждения CSS-02–07](docs/final-sprint/11-css-kingdom-contract.md),
[threat model](docs/security/final-04-css-threat-model.md) и
[план реализации](docs/final-sprint/12-css-implementation-plan.md).
На этапе 04A runtime оставался 10/29; реализация FINAL-04B описана выше.
CSS-01/v1 не меняется.

Проверки на финальном коде FINAL-03: **99 Django**, **69 frontend**,
production build, dependency/security checks; Chromium, Firefox и Edge
проверены в автоматическом браузерном gate.
[Foundation CI (3/3 SUCCESS)](https://github.com/artushbagratunyan/easy-learn/actions/runs/52288645402).
Сохранены CSRF/Origin, ограничения запросов, строгий HTML validation,
изолированный iframe sandbox/CSP и server-owned Completion.
Ручная проверка **новых** HTML-04–07 на ПК/физическом Android —
**NOT RUN (отложено владельцем)**; это не PASS. Независимая проверка педагогики,
полный accessibility audit и production TLS/backup/retention также не закрыты.

**Документация и история поставки:**
[FINAL-03 отчёт](docs/final-sprint/10-html-island-implementation.md) ·
[Матрица 29 миссий](docs/final-sprint/02-mission-readiness-matrix.md) ·
[Security review](docs/security/final-03-html-completion-review.md) ·
[HTML Island PR #42](https://github.com/artushbagratunyan/easy-learn/pull/42) ·
[План до 29/29](docs/final-sprint/03-release-roadmap.md).

Для чистой локальной SQLite после `migrate` выполнить по очереди:
`seed_learning_catalog`, `publish_wave31`, `publish_intro_missions`,
`publish_html_island --dry-run`, `publish_html_island`.
Команда последней публикации атомарна; проверяет существующие миссии и
отклоняет несовпадения вместо перезаписи данных. Для ранее использовавшейся
базы сначала выполнить резервное копирование и изучить инструкции миграции ниже.
Полный локальный QA gate: `python tools/run_security_gate.py --final-sprint --pilot --html-island`.

Исторический план после HTML milestone: **CSS Kingdom (CSS-02–07)**, после утверждения
точных учебных и безопасностных контрактов. Деплой и GitHub Release здесь не выполнялись.

---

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
git switch main  # проверенный HTML Island milestone; dev — интеграционная ветка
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
.\.venv\Scripts\python.exe manage.py publish_html_island --dry-run
.\.venv\Scripts\python.exe manage.py publish_html_island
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

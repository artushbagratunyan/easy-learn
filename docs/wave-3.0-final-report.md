# Wave 3.0 — Learning Reset: итог реализации

## Закрытие Wave 3.0 — решение COUnT от 09.12.2026

**Статус: Completed — внутренний milestone.** COUnT подтвердил визуальную
приёмку обновлённой html-01 и одобрил интерфейс без блокирующих замечаний.
Явно разрешена интеграция [PR #32](https://github.com/artushbagratunyan/easy-learn/pull/32)
в `dev` merge-коммитом после успешного CI на окончательном HEAD; оригинальные
коммиты сохраняются. Merge в `main`, релиз и начало Wave 3.1 не разрешены.

Одобренный код: `364489e033276efa5d07724cca9860f02d3936de`. Перед фиксацией
этого решения подтверждены актуальный HEAD PR, отсутствие конфликтов и PASS
всех трёх jobs [CI run 48326115389](https://github.com/artushbagratunyan/easy-learn/actions/runs/48326115389).
Закрывающий коммит меняет только документацию; для него CI проверяется повторно
перед merge. Merge SHA и push CI `dev` проверяются отдельно после интеграции,
их evidence доступно в PR и кратком итоговом сообщении о поставке.

Финальный review diff: блокирующих замечаний не выявлено. Проверены bounded
html5lib fragment parser, explicit ID/version/type registry, publication gates,
private-field allowlists, 32/64 KiB и version conflict, контролируемый catalog
upgrade/dry-run, safe React text rendering, пустой sandbox/no-referrer и неизменённый
CSP, CSRF/Origin, отмена stale replies и недоступность html-02. Crypto/settings,
rate limiter/retention, dependency locks, Actions pins/permissions, artwork/fonts
сохранены. Новые функции и полировка в рамках закрытия не выполнялись.

Статусы не объединяются:

- **PASS:** визуальная приёмка COUnT от 09.12.2026; технические тесты/build/audits
  и headless browser/HTTP/UX gates, подтверждённые предыдущими отчётами и CI.
- **NOT RUN:** самостоятельное прохождение абсолютным новичком, физические
  устройства, настоящая экранная клавиатура, Edge/Firefox в текущем gate.
  Отдельное подтверждение контента Hayk и независимое командное security review
  не заявляются. Визуальное одобрение COUnT не выдаётся за эти проверки.
- **BLOCKED до deployment evidence:** live TLS/proxy, retention supervisor,
  Windows ACL, backup/restore и production load. Публичный release не объявляется.

Ниже сохранены история реализации, результаты исходных проверок и ручной
сценарий. Приоритет текущего статуса — у решения о закрытии в этом разделе.

> Дополнение после ручной приёмки 09.12.2026: интерфейс короткой миссии
> переработан. Актуальные UX-изменения, метрики трёх размеров и повторный
> сценарий — в [UX review](wave-3.0-ux-review.md). Исходный отчёт ниже сохранён.

Дата: 09.12.2026. Владелец реализации/интеграции — COUnT.
Исходный статус до решения COUnT: локальный технический gate PASS, готово к
ручной приёмке; на тот момент завершение волны не объявлялось и merge/release
не выполнялись. Wave 3.1 не начата.

## Исходное состояние и объём

Проверены live remote refs: `origin/dev=ce4809549a3dd6d7b05d3280eef38122e348c5da`,
`origin/main=d47e2c77f2b86b1af249aadda05c944718b7ea21`. PR #31 merged;
открытых PR перед началом не найдено. Исходное рабочее дерево чистое,
ветка `feature/wave-3-learning-reset` создана от актуальной origin/dev.
История участников, старые отчёты и учебный материал Hayk сохранены.

Новая html-01 v2 «Первые слова» заменяет сложную документную задачу одним
HTML-фрагментом. Добавлены strict fragment validator, явный server registry,
версия контента, безопасный upgrade старого каталога, client capabilities,
постепенные подсказки и контекстный preview p/div. Исправлен stale result при
изменении и возврате того же кода. Dark/Light, shell и оригинальные assets сохранены.

Полноценно работает только html-01. Для html-02–07 создана
[спецификация](learning/html-island-wave-3.md); старый «Семантический маяк»
адаптирован для будущей html-06. Общее число ID — 29. Не добавлены learner
accounts, progress, XP, runner или Codewars API. PQS-02 protections сохранены.

## Новая html-01

- HTML Island, starter, нет prerequisites, content_version=2.
- Цель: назначение HTML, открывающий/закрывающий тег и смысл p против div.
- Старт: `<div>Добро пожаловать на остров!</div>`.
- Задача: заменить оба тега на p, не меняя приветствие и не создавая оболочку документа.
- Ожидается: `<p>Добро пожаловать на остров!</p>`.
- Подсказки открываются по одной: тег абзаца → p вместо div → оба парных тега.
- Проверяются DOM и нормализованный текст; регистр тегов и пробелы допустимы.
  Один p, без атрибутов, вложенных элементов или другого содержимого.
- Feedback: paragraph/text/syntax; пустой ввод объяснён UI и отклоняется HTTP 400.
  Preview помогает увидеть результат, а успех подтверждает только сервер.

Public source — `docs/learning/html-01-v2.json`; эталон не добавлен отдельным
полем клиенту. Старая fixture сохранена в backend как baseline v1 для upgrade.

## Проверки и evidence

Окружение: Node 24.14.1, чистый Python 3.14.5 venv, Chromium 151.0.7922.34.
Все DB-проверки выполнялись на in-memory или одноразовых SQLite; действующая
пользовательская БД не мигрировалась, не удалялась и не заменялась.

- **PASS** — `npm ci`: чистая установка по существующему package-lock.
- **PASS** — чистый venv и hash-checked requirements-ci.lock + requirements.txt;
  `pip check`: нет нарушенных зависимостей.
- **PASS** — `npm test`: 54/54. Проверены API/schema/fixtures, escaping,
  неподдерживаемые ID/версии, criterion identity, hints, preview profile.
- **PASS** — production `npm run build` (Vite 7.3.8).
- **PASS** — `manage.py test` из backend: 61/61, включая PQS-02 retention,
  конкурентный limiter/fail-closed и planned secret rotation.
- **PASS** — Django system check; `makemigrations --check --dry-run`: no changes.
- **PASS** — `tools/check_production.py`; W005/W021 явно DEFERRED по доменной
  политике, не silenced. Это не evidence реального TLS.
- **PASS** — `tools/check_learning_upgrade.py`: реальная схема learning.0002
  с v1 данными → миграция 0003/default1 → dry-run rollback → v2 upgrade → seed
  дважды. PK/lesson PK сохранены, четыре трека/одна миссия, остальные записи не удаляются.
  Unit tests дополнительно проверяют отказ на изменённый/скрытый baseline и private rules.
- **PASS** — `node tools/sync-learning-fixture.mjs --check`.
- **PASS** — npm audit: 0 vulnerabilities; существующий PyPI+OSV audit: 0 известных
  advisories для всех установленных pinned packages. Lockfiles не менялись.
- **PASS** — `tools/run_security_gate.py --wave21`: отдельная временная БД,
  собственные Django/API Vite/fixture Vite, остановлены только свои процессы.
  Chromium подтвердил opaque origin, parent DOM/cookie/storage isolation,
  CSP, отсутствие внешних загрузок/скриптов, блокировку popup/form/top navigation,
  CSRF через proxy и отказ чужому Origin. Feedback остаётся текстом.
- **PASS** — новая миссия через реальный сервер, адресная ошибка текста,
  progressive hints, edit/undo/canceled late reply, network/403/409/413/429 UI,
  fixture preview с отключённой серверной проверкой.
- **PASS** — Wave 2.1: маршруты, art, сохранение темы, mobile menu и шесть
  viewport 1920/1440/1366/1024/768/390. Дополнительно 375 px и reduced height
  375×420 с фокусом/вводом без горизонтального переполнения.
- **PASS** — реальный HTTP через Vite: success/text feedback; 20 конкурентных
  запросов дают только 200/429 и не превышают бюджет. Число принятых зависит
  от уже использованного окна; это не production load test.
- **PASS** — server regressions: events/style/src, script/iframe/SVG/MathML,
  внешние ресурсы, лишняя оболочка, HTML5 repair неправильной вложенности,
  глубина/число элементов и Unicode/32/64 KiB boundaries.
- **NOT RUN** — ручное прохождение абсолютным новичком, физические устройства,
  настоящая экранная клавиатура, Edge/Firefox и независимое командное review.
- **BLOCKED** до deployment evidence — live TLS/proxy, retention supervisor,
  Windows ACL, backup/restore policy, production load и эксплуатационный SLA.
- Hosted CI: локальная запись не выдаётся за hosted результат; смотреть checks
  Draft PR на окончательном SHA.

Промежуточные FAIL исправлены: старые assertions ожидали маяк/старый граф и
старые поля; они приведены к новой рубрике с сохранением transport/security
проверок. Первый test command из корня нашёл 0 tests и не считается PASS;
полный suite повторён из backend. Чистое окружение было запрошено до завершения
установки; первоначальный missing rest_framework исправлен ожиданием установки.
Финальные прогоны указаны выше. Локальные подробные логи — ignored `.wave30-qa/`.

## Figma и следующая волна

[Инвентарь](design/figma-feature-inventory.md) составлен по полному оригинальному
snapshot из .make (71 путь), а не только сокращённому UI ZIP. Найдены профиль,
аватары, XP/уровни/ранги/монеты/streak, достижения, инвентарь, сундуки, квесты,
демо-leaderboard, playground, регистрация/вход/выход, onboarding, настройки,
ARM/ENG/RUS, progress/unlock/continue, редактор/подсказки и CMS/Payload/Make
инфраструктура. Для каждой функции приведены source/component, визуальные
особенности, состояние Easy Learn, FE/BE изменения, зависимости, приоритет и волна.
Демо-прибавки гостя, фиктивные рейтинги, localStorage completions, клиентские
ответы/строковое grading и прототипная auth/runtime logic не импортировались.

[Контракт Wave 3.1](planning/wave-3.1-progress-contract.md) предлагает guest Django
session, Attempt и versioned MissionCompletion, атомарный unlock/progress,
идемпотентность, будущий XP ledger и guest claim. Есть запросы/ответы/ошибки,
retention предложения, concurrency/ownership критерии. DRAFT, требует COUnT+Artush;
Progress Engine не реализован. [Authoring guide](learning/challenge-authoring-guide.md)
задаёт собственные игровые задачи и provenance/licensing для стороннего материала.

## Задачи участников и ограничения

- **COUnT:** review Draft PR и технических результатов, независимое security review
  изменённых границ, затем решение о merge отдельным действием. Довести контракт
  с Artush до согласования, не начинать Progress Engine до этого.
- **Artush:** ручной сценарий ниже; устройство/browser/время/результат и дефекты;
  review контракта/данных/retention; будущий backend Progress Engine — Wave 3.1.
- **Hayk:** контентное review новой первой миссии и всех семи спецификаций,
  особенно последовательности html-02/03, html-06 и мини-курсов; не публиковать
  будущие миссии до отдельных validators/tests.

Успех новичка за несколько минут — цель ручной проверки, пока не доказанный
результат. Мобильная симуляция не подтверждает реальную клавиатуру или устройство.
html-04 требует отдельного asset/URL preview review, CSP img-src 'none' сохранён.
Завершения, прогресс и награды пока не сохраняются. Существующую БД обновлять
только после backup/dry-run по README. Старую content_version нельзя автоматически
перезачесть при появлении Progress Engine.

## Ручной сценарий первой миссии

1. Запустить приложение по README на отдельной тестовой БД; пройти главная →
   HTML Island → Основы HTML → Первые слова. Зафиксировать устройство/браузер/тему.
2. Прочитать короткое объяснение. Своими словами объяснить, что p — абзац,
   div — универсальный контейнер, а косая черта закрывает тег. Засечь время.
3. Проверить исходный div: получить подсказку про тег абзаца. Открывать hints
   по очереди, убедиться, что следующая не раскрыта заранее.
4. Поменять только открывающий тег, затем неверно закрыть: понятная ошибка
   синтаксиса без stack trace. Изменить приветствие: понятная ошибка текста.
5. Очистить редактор: видна инструкция, check недоступен. Восстановить заготовку.
6. Самостоятельно заменить div на p в обоих местах и проверить: сервер подтверждает
   успех, сцена меняется. Изменить и вернуть код: нужен новый check.
7. На телефоне открыть клавиатуру, поставить курсор в теги, набрать/удалить текст,
   прокрутить к preview/check, сменить ориентацию и тему; нет перекрытых кнопок,
   нечитаемого текста, потери введённого кода или горизонтального overflow.
8. Выключить сеть и проверить понятную ошибку; восстановить сеть, повторить check.
   Проверить reset confirm и reload (код не сохраняется, это ожидаемо).
9. В fixture-режиме preview работает, check отключён. html-02 недоступна как
   готовая миссия; в UI нет выдуманных XP, прогресса и наград.
10. Записать фактическое время, использованные подсказки и непонятные формулировки.
    Artush передаёт результаты COUnT/Hayk; автоматические checks не заменяют этот отчёт.

## Изменённые файлы

Перечень ниже относится только к Wave 3.0; локальные экспорты, venv, БД,
build output и QA logs не включаются в Git.

- `.github/workflows/ci.yml`
- `.gitignore`
- `ARCHITECTURE.md`
- `README.md`
- `TASK.md`
- `backend/apps/learning/catalog_revisions/html-01-v1.json`
- `backend/apps/learning/errors.py`
- `backend/apps/learning/html_check.py`
- `backend/apps/learning/management/commands/seed_learning_catalog.py`
- `backend/apps/learning/management/commands/update_learning_content.py`
- `backend/apps/learning/migrations/0003_challenge_content_version_and_more.py`
- `backend/apps/learning/models.py`
- `backend/apps/learning/publication.py`
- `backend/apps/learning/registry.py`
- `backend/apps/learning/serializers.py`
- `backend/apps/learning/submissions.py`
- `backend/apps/learning/test_learning_reset.py`
- `backend/apps/learning/tests.py`
- `backend/apps/learning/validators.py`
- `docs/api-contract.md`
- `docs/design/figma-feature-inventory.md`
- `docs/learning/challenge-authoring-guide.md`
- `docs/learning/html-01-v2.json`
- `docs/learning/html-island-wave-3.md`
- `docs/learning/wave-0-content.md`
- `docs/planning/wave-3.1-progress-contract.md`
- `docs/security/wave-3.0-review.md`
- `docs/wave-3.0-final-report.md`
- `frontend/src/components/CheckResult.jsx`
- `frontend/src/components/HtmlPreview.jsx`
- `frontend/src/features/learning/fixtures/html-01.json`
- `frontend/src/pages/MissionPage.jsx`
- `frontend/src/services/catalogSchema.js`
- `frontend/src/services/checkApi.js`
- `frontend/src/services/missionCapabilities.js`
- `frontend/src/services/previewHtml.js`
- `frontend/src/styles/restoration.css`
- `frontend/tests/catalog.test.mjs`
- `frontend/tests/check.test.mjs`
- `frontend/tests/learning.test.mjs`
- `tools/check_learning_upgrade.py`
- `tools/check_wave2_http.py`
- `tools/run_security_gate.py`
- `tools/sync-learning-fixture.mjs`
- `tools/wave2_playwright_gate.mjs`

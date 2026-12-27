# EASY-LEARN-FINAL-01 — аудит репозитория

Дата: 27.12.2026. Исходный SHA: `8bc43c3a752abd1b0cd4c8f45a93945f2eee86bb`.
Ветка: `feature/final-sprint-01` от свежего `origin/dev`.

## Полученные факты

Рабочая папка Documents содержала материалы прежних прогонов, без `.git`.
Существующий Desktop checkout был чистым, на `feature/presentation-v1`, на один
коммит позади его tracking ref. Он не изменялся. Для задания выполнен новый clone
в `Documents/ChatGPT/easy-learn/final-sprint`. Пользовательские БД не читались.

| Ref после clone | SHA | Вывод |
| --- | --- | --- |
| main | 8bc43c3a752abd1b0cd4c8f45a93945f2eee86bb | Совпадает с dev; прежнее описание «main на Wave 2.1» устарело |
| dev | 8bc43c3a752abd1b0cd4c8f45a93945f2eee86bb | Исходная интеграционная версия |
| feature/presentation-v1 | 8bc43c3a752abd1b0cd4c8f45a93945f2eee86bb | Полностью интегрирована; отдельных изменений нет |
| feature/count-wave31-integration-qa | a142aa63534dbb275178611ba3685d448dfa00c5 | Входит в dev через 6871e03 |

`git log dev..main` и `git log dev..feature/presentation-v1` пусты.
В этой задаче merge, release, изменение участников и переписывание истории не выполняются.

## PR и CI

| PR | Фактическое состояние GitHub | Содержание |
| --- | --- | --- |
| [36](https://github.com/artushbagratunyan/easy-learn/pull/36) | MERGED → dev, 3e1a438 | Контракт, HTML-контент и frontend progress |
| [37](https://github.com/artushbagratunyan/easy-learn/pull/37) | MERGED, base main, API сообщает 2dab9e6 | Backend Wave 3.1; не отдельный новый backend |
| [38](https://github.com/artushbagratunyan/easy-learn/pull/38) | MERGED → dev, 2dab9e6 | Та же backend-ветка; в истории dev виден merge PR #38 |
| [39](https://github.com/artushbagratunyan/easy-learn/pull/39) | MERGED → dev, 6871e03 | Terminal 409 и интеграционные проверки |

У всех четырёх PR checks SUCCESS. Это историческое свидетельство, а не проверка
новой ветки. Hosted CI исходного **точного SHA** отдельно проверен:
[dev](https://github.com/artushbagratunyan/easy-learn/actions/runs/51265118691),
[main](https://github.com/artushbagratunyan/easy-learn/actions/runs/51265152942) — SUCCESS.
Проверки поставки этой задачи фиксируются в [отчёте](04-validation-report.md).

## Фактическая реализация

- GuestActor связан с нативной Django DB session; отдельная HttpOnly cookie,
  server-owned identity, 30 дней idle / максимум 90 дней. Аккаунтов/claim нет.
- Attempt, MissionCompletion и replay записываются атомарно. Уникальность
  actor/mission/version и проверки происхождения Completion находятся на сервере.
  Повтор body/key возвращает исходный ответ; иной body — 409, окно — 24 часа.
- Progress/unlock рассчитывается по опубликованным версиям и prerequisite registry.
  Клиент не присваивает completion. Редактор не сохраняет исходный код после reload.
- HTML-01/v2, HTML-02/v1, HTML-03/v1: approved JSON, строгие HTML fragment validators,
  scoped preview, последовательное открытие и повторяемая публикация.
- CSS-01, JavaScript-01, Python-01/v1: уже существующие вводные задания из
  Presentation V1. CSS — одна ограниченная декларативная грамматика;
  JS — литеральный console.log; Python — AST одной print-команды. Произвольного
  исполнения нет. Их учебная цель уже старого реестра, см. [матрицу](02-mission-readiness-matrix.md).
- CSRF/Origin, byte limits, fail-closed shared SQLite limiter, явные ошибки сети,
  409/429, retention, синтетический backup/restore покрыты текущими проверками.
  Реальный scheduler, TLS, ACL и production recovery этим не подтверждаются.

## Presentation V1

Сравнение деревьев dev/presentation не обнаружило отсутствующих улучшений.
Hero/atlas, четыре мира, оригинальные assets и emblem, local fonts/licenses,
Dark/Light, responsive navigation, reduced motion и конечная success-анимация
уже в dev. Повторная интеграция и новый редизайн не нужны.
Актуальные проверки включают существующий `presentation_browser_check.mjs`.
Наблюдение headless layout и ограниченная проверка анимаций не доказывают
эргономику на физическом телефоне или GPU/FPS на слабом устройстве.

## Исправления этой поставки

1. Воспроизведено тестами: `publish_intro_missions` молча заменяла изменённые
   prerequisites опубликованной миссии и принимала изменённые private rules.
   Теперь несовпадение вызывает CommandError и rollback, пользовательские изменения
   сохраняются. Добавлены проверки идентичности payload и `--dry-run`.
2. Общий disposable gate не публиковал intro-миссии и не запускал presentation
   regression. Новый `--final-sprint` расширяет проверку без изменения обычных режимов.
3. Добавлена live проверка шести миссий и доступных Chromium/Firefox/Edge,
   desktop/mobile, тем и базовой accessibility. Ограничения указаны в отчёте.
   Hosted прогон выявил общие бюджеты соседних тестов: read 120/120 и отдельный
   process-local CatalogThrottle. Runner изолирует disposable rate windows и
   перезапускает только свой backend между независимыми suites; лимиты приложения
   не изменены. Окончательный код 7ea8223 имеет SUCCESS всех трёх hosted jobs.
4. Исправлены вводящие в заблуждение текущие статусы README/архитектуры;
   исторические отчёты и авторство сохранены. Созданы матрица и release roadmap.

Не реализованы массово новые миссии; не менялись API, schema, sandbox/CSP или стек.

## Оставшиеся расхождения и блокеры

23 ID не имеют runtime-миссий. HTML-04–07 — текстовые спецификации разной полноты;
CSS/JS/Python-02–07 — строки плана, final-01 — концепция. Старые документы
Wave 0/3.0 описывают свои даты и не являются текущей спецификацией первых миссий.
Общая архитектурная идея sandboxed JS — будущее, текущий preview остаётся без scripts.
Независимая приёмка, deployment, accessibility review и контентная полнота открыты.
Wave 3.1 и продукт целиком завершёнными не объявляются.

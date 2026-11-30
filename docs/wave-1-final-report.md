# Wave 1 — закрытие внутреннего технического milestone

30.11.2026, COUnT. **Wave 1 закрыта как внутренний технический milestone:** технические критерии выполнены. COUnT перенёс ручную браузерную приёмку (**DEFERRED**) и физические мобильные проверки в последующие волны; это больше не блокирует merge [PR #20](https://github.com/artushbagratunyan/easy-learn/pull/20) в `main`. Перед публичным стабильным релизом эти проверки обязательны. Автоматические тесты, HTTP и Edge headless не заменяют ручную приёмку и не переводят невыполненные проверки в PASS.

## Окружение и исходные ветки

- Работа выполнена в новом Git clone `easy-learn`, локальная `main` была чистой, origin доступен, история не shallow. Получены все remote branches; создана локальная `dev`, отслеживающая `origin/dev`. Git identity: `count-rzy <suren13.128@gmail.com>`. Доступны Git, Python 3.14.8, Node.js 24.13.0 и npm 11.6.2; GitHub CLI отсутствует. Созданы игнорируемый `backend/.venv`, локальная SQLite БД и `frontend/node_modules`.
- Перед интеграцией `origin/dev` был `59545d4`, ветка Artush `1d45f20` опережала его на 3 коммита, ветка Hayk `3d33753` имела 2 собственных коммита и отставала на 20. `origin/main` имела отдельный прямой коммит `a86e271` с изменением заголовка README; он включён обычным merge `392bb60`, авторство сохранено. Добавленный им ведущий пробел перед `#` исправлен отдельно, чтобы заголовок снова был Markdown-заголовком.
- Старые ветки Wave 0 и `feat/count-learning-foundation` проверены: независимых новых изменений сверх уже интегрированной истории нет.

## Ревью участников и исправления

- **Artush:** модели Track/Lesson/Challenge, миграция, реестр 29 ID, политика публикации, seed, пять read-only endpoints, явные serializers и тесты проверены против контракта 0.1. Seed дважды дал 4 Track / 1 Lesson / 1 Challenge без дубликатов. Конфликтующие записи не перезаписываются, транзакция прерывается. Опубликованы только четыре мира, `html-foundations`, `html-01`; `final-01` не опубликована.
- В исходном коммите Artush `889b0c8` добавлен Rollup WASM override без lockfile. В исправлении `375ab58` override удалён, `dev:fixtures:lan` сохранён. Там же добавлено безопасное журналирование класса непредвиденной ошибки. Текст исключения и приватные правила не уходят в ответ или лог.
- **Hayk:** оригинальные коммиты `18d2bfc`, `3d33753` сохранены. Ветка содержала устаревшие 7/7/7/8, «Привет, мир!», «Первый маяк» и старые маршруты. После обычного merge свежей `dev` конфликт в `wave-0-content.md` разрешён в пользу утверждённых 7/7/7/7 + `final-01`, `html-01` «Семантический маяк» и `html-foundations` «Основы HTML». Адаптированная спецификация Айка в `docs/learning/wave-1-ui-spec.md` сохраняет тёмную палитру, тёплый HTML-акцент, карточку урока, вертикальный путь, состояния, подсказки и доступность. Альтернативные учебные идеи оставлены с указанием автора в `hayk-wave-1-proposals.md`.
- **COUnT:** сохранена модульная архитектура PR #16. Добавлены переход к первой опубликованной миссии, возврат к уроку, фокусируемые блоки кода, вертикальный путь миссий, двухколоночная desktop-компоновка и заголовок вкладки по текущему экрану. Ни редактор, ни execution, ни прогресс не добавлены.

## Архитектура и интеграция

- Стек: React + Vite + JavaScript; Django + DRF; SQLite. Маршруты `/`, `/worlds`, `/worlds/:slug`, `/worlds/:slug/lessons/:lessonSlug`, `/missions/:missionId`. По умолчанию frontend использует реальный same-origin Django API; fixtures доступны только в явном dev-режиме и не включаются после ошибки сервера.
- Проверены GET `/api/tracks/`, `/api/tracks/html/`, `/api/lessons/?track=html`, `/api/lessons/html-foundations/`, `/api/challenges/html-01/` как прямые HTTP-запросы и через Vite proxy. В обоих случаях 200 и согласованные JSON-схемы. `html-02` возвращает 404, неправильный `track` — 400, `/check/` отсутствует. Реальный frontend API client разобрал все пять ответов без приватных полей.
- Каталог показывает четыре мира; HTML Island — один опубликованный урок и одну миссию. Три других мира имеют пустые списки. `mission_count=7` — утверждённый план на мир, не число опубликованных заданий. Итоговая `final-01` связана с четырьмя мирами в контракте, но не создаёт пятый мир и не публикуется в Wave 1.

## Проверки

- Frontend: `npm ci`, **44/44 теста**, production build и `npm audit --audit-level=low` — 0 известных уязвимостей. Fixture sync и соответствие утверждённому html-01 покрыты существующими тестами.
- Backend: `manage.py check` без замечаний, `makemigrations --check --dry-run` без изменений, `migrate`, повторный seed, **21/21 Django тест**. PyPI advisory check для шести установленных distributions — без активных известных находок.
- Integration: живые HTTP-запросы ко всем пяти endpoint через Django и Vite; frontend client разобрал данные. Edge 158 headless реально загрузил `/`, `/worlds/html`, урок и миссию; проверены viewport 390 и 800 px, отсутствие общей горизонтальной прокрутки, видимые заголовки и отсутствие API-ошибки. Desktop screenshot миссии также просмотрен. Это браузерный рендер, не ручная приёмка человеком и не физический телефон.
- Ручная приёмка — **DEFERRED**. Физические проверки: iPhone **BLOCKED**, Android tablet **PENDING**. Ручные прогоны Chrome/Firefox/Edge по матрице и клавиатурная приёмка человеком — **NOT TESTED**. Точный сценарий для COUnT — `docs/wave-1-manual-acceptance.md`; checklist Artush — `docs/wave-1-backend-checklist.md`. Результаты нужны перед публичным стабильным релизом.

## Безопасность и ограничения

- Подробные подтверждённые/исправленные проблемы и будущие риски — в `docs/security/wave-1-review.md`. Read-only API не выдаёт `validation_rules`, React выводит HTML как текст, Django сохраняет CSRF/host validation. Неожиданный HTTP 500 санируется и фиксирует класс ошибки в серверном журнале.
- `CatalogThrottle` использует локальный кэш процесса и прямой `REMOTE_ADDR`; перед многопроцессным публичным развёртыванием нужен общий лимитер. `check --deploy` с `DEBUG=0` и тестовым секретом сохраняет W005/W021 для HSTS subdomains/preload до проверки доменов.
- Branch Protection остаётся согласованным необязательным улучшением; административные права не запрашивались. Публичное приложение не развёртывалось, стабильный v1.0 не создан.

## Git, авторство и статус

- [PR #16](https://github.com/artushbagratunyan/easy-learn/pull/16) — frontend foundation; [PR #17](https://github.com/artushbagratunyan/easy-learn/pull/17) — Artush + исправление `375ab58`, успешный [CI](https://github.com/artushbagratunyan/easy-learn/actions/runs/46429832478), merge `b969b50`; [PR #18](https://github.com/artushbagratunyan/easy-learn/pull/18) — Hayk + merge `2671ca5`, успешный [CI](https://github.com/artushbagratunyan/easy-learn/actions/runs/46430386637), merge `c874b7b`. Оригинальные коммиты участников остаются достижимыми, авторские email не менялись, squash/rebase/force push не применялись.
- [PR #19](https://github.com/artushbagratunyan/easy-learn/pull/19) — финализация COUnT, head `7817d4a`, успешный [CI](https://github.com/artushbagratunyan/easy-learn/actions/runs/46432269582), merge `8f75a96`. После последней проверки `main` содержала отдельный коммит `7ae7ad1` (MIT LICENSE). Он включён в `dev` обычным merge-коммитом без изменения исходных коммитов. [PR #20](https://github.com/artushbagratunyan/easy-learn/pull/20) — перенос завершённого внутреннего milestone в `main` по решению COUnT. GitHub Contributors может обновляться с задержкой или не сопоставлять email Айка с профилем; история коммитов является проверяемым источником авторства.
- **Отложенный gate публичного стабильного релиза:** документированный ручной браузерный результат, проверки физического iPhone и Android tablet. Открытые задачи сохраняют эти статусы. Wave 2 не начиналась.

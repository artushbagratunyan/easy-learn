> Исторический снимок на e4cc25c (FINAL-07A). Ссылки внутри исходного текста относятся к прежнему расположению файла. Актуальные статусы находятся в основных документах и report35.

# Easy Learn — архитектура и логика проекта / Project Architecture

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


**FINAL-06A: P-A предложен, не утверждён и не реализован.**
[Контракты22](docs/final-sprint/22-python-universe-contract.md) и
[модель угроз](docs/security/final-06-python-threat-model.md) описывают
server CPython AST-only + независимый client parser/typed evaluator,
bounded for/fuel/heap, без исполнения learner Python.
Lezer — кандидат до exact-package/security/license/conformance gate.
Сейчас22/29/Python1/7;06B только после явного owner approval.
Legacy Python01/v1 не переносится на новый evaluator.

> **FINAL-05B:** approved J-A: esprima2 server / Acorn client, bounded typed AST
> interpretation, fixed React illustration/virtual DOM/events. Learner source
> не становится host JavaScript/Python/DOM. Server-owned Attempt/progress API
> прежний, новый check_type js_bounded только для JS02–07/v1. JS01 literal-only
> неизменён. Atomic publisher даёт22/29. [Результаты](docs/final-sprint/20-javascript-city-implementation.md)
> · [Review](docs/security/final-05-javascript-implementation-review.md).

> **FINAL-04B:** CSS02–07/v1 используют tinycss2 server AST / CSS Tree client AST
> и одинаковый finite IR. Только сервер присуждает Completion. Отдельный CSS
> preview выбирает enum attrs и fixed developer HTML/stylesheet; SHA-256/native
> Web Crypto и hash-only CSP, empty sandbox, без raw CSS/URL в DOM/CSSOM.
> HTML CSP/introCSS01 не изменены. publish_css_kingdom атомарен/dry-run,
> повторные intro-команды сохраняют полный CSS lesson и старые PK/progress.
> [Implementation report](docs/final-sprint/13-css-kingdom-implementation.md).


> **FINAL-03 / HTML-05–07:** отдельные strict fragment validators для карточки
> и landmarks; отдельный strict document validator для HTML-07. Typed tokenizer
> на клиенте строит ограниченное дерево, затем синтезирует только attribute-free
> body внутри прежнего iframe. Head/title/URL из исходника не выполняются;
> a превращается в текст, img опускается; карта и переход остаются фиксированной
> схемой C-03. `publish_html_island --dry-run`/publication добавляет три главы
> атомарно; прежние seed/publish сохраняют полный урок, PK/Completion не заменяются.
> Итог на FINAL-03 — HTML 7/7, всего 10/29; ручная приёмка NOT RUN (owner-deferred).

> **FINAL-03 / HTML-04:** scoped HTML5 data validator (`html_island_check.py`),
> version 1, prerequisite html-03. `publish_html04 --dry-run` проверяет весь
> HTML baseline без записи; публикация транзакционна и сохраняет прежние ID.
> Учебный iframe остаётся с пустым sandbox и CSP `img-src 'none'`. Отдельная
> схема принимает только разобранную точную модель: показывает developer-owned
> SVG и постоянный React Link, никогда learner src/href или raw HTML.
> [Реализация и ограничения](docs/final-sprint/10-html-island-implementation.md).

> Стартовый план продукта. Это проектная основа, а не обещание, что все перечисленные функции войдут в первую версию.

> **Согласовано 28.11.2026:** дизайн Figma Make — визуальный и UX-референс, не техническая база. Технологии: React + Vite на обычном JavaScript (без TypeScript), Django + DRF, SQLite для первого этапа. Next.js и PostgreSQL не входят в начальный каркас. Решение о смене базы принимается по результатам проверки нагрузки перед публичным запуском.

> **Wave 0, 29.11.2026:** тогда были реализованы только главная, список/страницы миров, 404 и read-only health. В Wave 1 добавлены read-only каталог, урок и одна опубликованная миссия; редактор и проверка кода остаются целевой архитектурой. Канонические [API 0.1](docs/api-contract.md), [реестр Hayk](docs/learning/wave-0-content.md) и [подтверждение COUnT](docs/wave-0-decisions.md) согласуют документы.

## 1. Идея проекта / Product idea

### Исторический снимок FINAL-01, 27.12.2026

Реализованы гостевая DB session, Attempt/Completion/replay и server-authoritative
versioned progress. Каталог после seed + publish_wave31 + publish_intro_missions
содержит HTML-01/v2, HTML-02/03/v1 и CSS/JavaScript/Python-01/v1.
HTML preview сохраняет пустой sandbox и строгий CSP. Intro CSS принимает только
ограниченные свойства; JS — одну литеральную console.log, Python — AST одной
print-команды. Это проверка данных, без исполнения произвольных программ.
Аккаунты, награды, полноценные runners и остальные 23 миссии не реализованы.
[Фактическая матрица](docs/final-sprint/02-mission-readiness-matrix.md) и
[план релиза](docs/final-sprint/03-release-roadmap.md) уточняют старые этапы ниже.

### Wave 3.0 — историческая граница реализации (09.12.2026)

`html-01` v2 «Первые слова» заменяет старый документный маяк одним fragment
упражнением p/div. Полный новый порядок HTML и происхождение материала:
[спецификация](docs/learning/html-island-wave-3.md). Реестр остаётся 29 ID;
html-02–07 не опубликованы и не имеют рабочих валидаторов.

Серверный `validators.py:VALIDATORS` явно сопоставляет `(mission_id, content_version)`
с типом проверки и доверенной callable. Ни DB check_type, ни private JSON не
импортируют код. Публикация и public catalog проверяют регистрацию; submissions
выбирает ту же callable. Новый HTML validator добавляется своей регистрацией,
без переписывания HTTP transport. `html_check.py` использует strict html5lib
parseFragment, allowlist p/div без атрибутов, глубину <5 open elements и ≤128
вставок; общие лимиты 32/64 KiB остаются. Парсер не делает сеть/исполнение.

Frontend выбирает поддержку через `missionCapabilities.js` (ID, версия, тип,
preview profile и criterion IDs), а `checkHtmlMission(mission, code)` строит путь
и проверяет ID/версию/feedback. Только опубликованные данные API попадают в
редактор; fixture — явное исключение для разработки, без POST проверки.
Preview profile first_words выпускает только p/div без атрибутов; неизвестный
профиль не выпускает ни одного learner тега. CSP/sandbox не ослаблены.
Изменение кода отменяет запрос и делает прежний результат устаревшим даже при undo.

`Challenge.content_version` введена схемной миграцией 0003 с default=1 для
существующих записей. Новый seed создаёт v2. Однонаправленная команда
update_learning_content с обязательным from-version и dry-run сравнивает весь
публичный v1 snapshot, lesson, связи и private rules до атомарного обновления.
Неизвестные изменения вызывают отказ; пользовательская БД не менялась агентом.
Attempt/Completion отсутствуют; будущие результаты должны ссылаться на версию,
как описано в [контракте Wave 3.1](docs/planning/wave-3.1-progress-contract.md).

Подготовка Wave 3.1: COUnT принял предложения Artush по контракту; публичные
payloads html-02/03 и главы переданы в [контентной поставке](docs/learning/wave-3.1/README.md).
Это не runtime-публикация. Guest/Attempt/Completion/progress API ожидают Artush;
frontend capabilities и preview profiles пока поддерживают только html-01/v2.
COUnT утвердил самостоятельный минимальный MissionCompletion с nullable Attempt/SET_NULL; Attempt purge через 90 дней не удаляет зачёт живого владельца. Реализация и миграции — Artush, детали в каноническом контракте.

[Figma inventory](docs/design/figma-feature-inventory.md) охватывает полный snapshot,
включая Player System. Профиль/геймификация/авторизация оригинала не импортированы.
Дорожная карта TASK.md имеет приоритет над историческими целевыми разделами ниже.

### Реализованная интеграция Wave 1 / Current learning catalog

Landing сохранён. Frontend разделён на `app` (routes/layout/provider), `pages`,
`components`, `features/learning` (визуальные сведения миров и минимальный fixture),
`services` (API 0.1, публичные схемы, fixture transport, ownership запросов),
`hooks` (состояние ресурса), `styles`; тесты — `frontend/tests`.
Путь: `/worlds/:slug` → `/worlds/:slug/lessons/:lessonSlug` → `/missions/:missionId`.
Страницы имеют loading/error/empty/not-found, breadcrumbs и безопасные текстовые
примеры. Read-only API является источником по умолчанию. Fixtures включаются
только явным dev mode, не используются как fallback и не содержат скрытых правил.
AbortController и ownership запроса предотвращают устаревшие ответы при навигации.
Optional initialResources поддерживает детерминированный SSR-рендер в тестах;
сеть всегда проходит публичные schema allowlists. Это не пользовательский ввод.

**Wave 2.1, 02.12.2026:** визуальная оболочка в `app/AppLayout.jsx` и
`components/Header.jsx` использует React Router и хранит только выбор темы.
`components/Atlas.jsx` и `WorldCard.jsx` получают опубликованные треки через
существующий каталог API и локальные изображения `frontend/public/adventure/`.
Переменные тем и Figma-стили находятся в `styles/restoration.css`;
`i18n/ui.js` содержит начальные русские строки статической оболочки, но не
переводит серверные учебные материалы. В миссии сцена отделена от sandboxed
`HtmlPreview`; успех сцены зависит от результата Django. `previewHtml.js`,
`checkApi.js` и backend-контракт не изменились. [Отчёт](docs/wave-2.1-design-report.md).

**EN.** COUnT's Wave 1 frontend foundation adds modular routes/pages and a
replaceable read-only API 0.1 catalog source. Explicit development fixtures cover
the approved first HTML path only. API errors never switch data sources. Examples
are escaped text; editor/preview/check zones are disabled. Artush's Django
catalog publishes four worlds, one HTML lesson and html-01 through five GET
endpoints. Hayk's UX specification informs the learning screens. No learner
accounts, execution or progress is added. Manual device acceptance remains open;
Wave 1 is not declared complete. See [integration report](docs/wave-1-final-report.md).

**RU.** Easy Learn — full-stack образовательный сайт для новичков, которые хотят освоить HTML, CSS, JavaScript и Python. Пользователь выбирает направление, проходит мини-курс с видео или анимированными объяснениями и семь практических миссий. После четырёх миров предусмотрена одна итоговая миссия: 7/7/7/7 + 1 = 29. Игровая механика помогает поставить цель, увидеть результат и понять ошибку.

**EN.** Easy Learn is a full-stack beginner platform for HTML, CSS, JavaScript and Python. Each track has a short video/animated mini-course and seven missions; one shared final mission follows the four worlds (29 total). Game mechanics support real coding practice, feedback and understanding errors.

### Для кого / Audience

- Новички без опыта или с небольшим опытом.
- Ученик проходит путь самостоятельно; командные задания используются для практики и взаимного ревью, а не обязательной регистрации команд.
- Стартовый язык объяснений — русский; архитектура контента допускает английскую версию.

### Принципы / Principles

1. Учим через действие: объяснение короткое, практика занимает основное время.
2. Задания проверяют конкретный навык и дают понятную обратную связь.
3. Подсказки раскрываются постепенно; решение не показывается сразу.
4. Игровая оболочка не скрывает обычный код и реальные термины.
5. Четыре направления связаны общими проектами, но изучаются отдельными понятными шагами.

## 2. Структура обучения / Learning experience

### Путь пользователя / Learner journey

1. Главная показывает четыре раздела: HTML, CSS, JavaScript, Python.
2. Пользователь открывает раздел и видит описание, навыки и примерную длительность.
3. Перед задачами он проходит мини-курс: короткие главы с видео **или** анимированными схемами, кодовыми примерами, паузами-вопросами и мини-проверками. Видео не обязательно для каждой темы; анимация должна объяснять изменение кода/состояния, а не быть декоративной.
4. После курса открываются семь миссий направления, от базовых к более сложным. После четырёх миров — одна общая итоговая миссия. Количество не означает готовность содержания или безопасного исполнения.
5. После каждой задачи ученик получает результат, понятное объяснение, подсказки по ступеням и кнопку перехода дальше. Ошибка не блокирует обучение.
6. В конце раздела — мини-проект, где навыки объединяются; после завершения виден прогресс и следующий рекомендуемый раздел.

### Что делает курс игровым / Game mechanics by track

| Раздел | Мини-курс объясняет | Игровая практика / Practice loop |
|---|---|---|
| HTML | Как браузер строит дерево страницы; роль тегов, атрибутов и семантики | «Собери страницу» из реальных HTML-тегов; затем напиши разметку сам и проверь предпросмотр/структуру |
| CSS | Как каскад, box model и layout меняют отображение | «Повтори образец»: редактируй CSS и сравнивай результат с целью; прогресс по визуальным критериям, а не по единственно правильному набору свойств |
| JavaScript | Как значения, условия, циклы и события меняют состояние программы | «Оживи устройство/комнату»: напиши обработчик, условие или функцию; анимация показывает изменение состояния после запуска кода |
| Python | Как данные проходят через выражения, условия, циклы и функции | «Экспедиция/инвентарь»: напиши код для распределения ресурсов, выбора маршрута или обработки списка; визуальный трейс показывает значения переменных по шагам |

Игры не должны сводиться к выбору готового ответа. В большинстве задач ученик пишет или исправляет код. Выбор ответа допустим в мини-проверках после объяснения и не засчитывается как основная практика.

### Формат задания / Challenge format

Каждая задача содержит цель, контекст, инструкции, объяснение, стартовый код, критерии, 1–3 подсказки и ожидаемое поведение. Публичные поля определяет API 0.1; скрытые правила и ответы не выдаются. Разбор решения и дополнительные упражнения — будущие расширения. Типы: дописать код, починить баг, предсказать вывод, получить целевой результат, расширить мини-проект. Семь миссий каждого мира распределены по сложности; одна итоговая связывает четыре направления.

**EN.** The learner selects one of four tracks, completes a short mini-course and seven progressively harder coding missions. Chapters use video or purposeful animations, examples and tiny checks. One shared final mission follows all four tracks: 7/7/7/7 + 1 = 29. Readiness and safety remain separate gates. Most missions require writing or fixing code; multiple choice is reserved for quick knowledge checks.

## 3. Как обучать четырём темам / Learning loop for four subjects

Каждый уровень использует один цикл: **короткая цель → пример → действие с кодом → проверка → подсказка/разбор → следующий шаг**.

| Направление / Track | Игровой формат / Game format | Что реально пишет ученик / Actual coding |
|---|---|---|
| HTML | «Собери страницу»: расставить недостающие смысловые элементы; «найди сломанную разметку» | Теги, атрибуты, вложенность, формы и семантическая структура |
| CSS | Визуальная задача по референсу: приблизить карточку/сцену к образцу; CSS Battle — только источник вдохновения | CSS-свойства, селекторы, box model, flexbox/grid, responsive styles |
| JavaScript | «Оживи интерфейс»: кнопки, счётчик, таймер, выбор ответа; отладка короткого фрагмента | Переменные, условия, циклы, функции, массивы/объекты, DOM и события |
| Python | «Логика экспедиции»: вычислить ресурс, выбрать маршрут, обработать ответы; пошаговая отладка | Вывод/ввод, типы, условия, циклы, функции, коллекции и простые алгоритмы |

**Правило:** игровая цель всегда переводится в учебное действие. Например, «открыть дверь» означает написать условие и увидеть, как оно меняет исход; не просто нажать игровую кнопку.

### Примеры заданий / Example challenges

- **HTML — восстанови карточку профиля:** вставить `header`, `main`, заголовок и список в правильную структуру; проверка показывает, какой смысловой блок отсутствует.
- **CSS — повтори интерфейс:** изменить несколько свойств и сравнить результат с целевым изображением; проверять размеры/расположение с допуском, а не требовать один точный набор свойств.
- **JavaScript — почини счётчик:** найти, почему клик не меняет число, затем самостоятельно добавить уменьшение и сброс.
- **Python — распредели припасы:** написать функцию, которая принимает количество участников и еды, затем возвращает остаток; добавить граничные случаи.
- **Интеграционный проект — мини-портфолио:** HTML строит разделы, CSS оформляет их, JS добавляет фильтр/переключатель, Python решает отдельную задачу обработки данных или позже используется для серверной части проекта.

## 4. MVP и этапы / MVP and phases

### MVP (первый работающий учебный контур)

1. Главная с выбором одного из четырёх разделов.
2. Страница раздела с планом мини-курса и семью миссиями по сложности; общая итоговая миссия следует за четырьмя мирами.
3. Мини-курс: главы с видео/анимацией, примерами кода и встроенными микро-проверками.
4. После завершения курса — страница задач с редактором, предпросмотром/запуском, подсказками, проверкой и разбором.
5. Мини-проект и прогресс по навыкам.
6. Гостевой режим или регистрация — команда решит до разработки аккаунтов; прогресс гостя можно временно сохранять локально.

### После MVP

- Больше уроков и объединённые мини-проекты.
- Профиль, достижения, ежедневная цель и мягкая система опыта.
- Совместное прохождение/ревью между участниками.
- Python runtime в отдельном Web Worker через Pyodide или изолированный серверный исполнитель. Не запускать присланный Python-код напрямую внутри Django.
- Более точная проверка визуальных CSS-задач и дополнительные режимы.

## 5. Стек и архитектура / Stack and architecture

**Решение:** React + Vite на обычном JavaScript на фронтенде, Django + Django REST Framework на бэкенде, SQLite для первой версии данных. Это full-stack веб-приложение. Учебный HTML/CSS/JS остаётся обычным HTML/CSS/JS: React используется для интерфейса платформы. Figma Make не задаёт стек реализации; TypeScript в проект не вводить.

SQLite позволяет запустить продукт без отдельного сервера БД. Django ORM оставляет возможность перейти на PostgreSQL после проверки миграций. Перед публичным запуском проверить параллельные записи попыток и прогресса: у SQLite один писатель одновременно; при блокировках, нескольких экземплярах приложения или требованиях высокой доступности выбрать PostgreSQL. Не использовать SQLite-специфичный SQL в бизнес-логике.

### Границы компонентов / Component boundaries

- **Frontend (React):** маршруты, страницы треков/заданий, редактор, предпросмотр, подсказки, состояние интерфейса, клиент API.
- **Backend (Django/DRF):** аккаунты, каталог уроков и заданий, попытки, результаты проверок, прогресс и административное редактирование контента.
- **Database (SQLite на первом этапе):** пользователи, треки, уроки, задания, тестовые случаи, попытки и прогресс. Критерии пересмотра — выше.
- **Code execution:** HTML/CSS/JS — изолированный `iframe` с `sandbox` и сообщениями по ограниченному протоколу. Python — не исполнять на Django-процессе; сначала задачи с ожидаемым выводом/логикой, затем отдельный изолированный runtime.

### Предлагаемая структура репозитория / Proposed repository structure

```text
easy-learn/
├── ARCHITECTURE.md
├── TASK.md
├── SECURITY.md
├── README.md
├── .gitignore
├── frontend/
│   ├── package.json
│   └── src/
│       ├── app/                 # router, providers, app shell
│       ├── pages/               # Home, Track, Lesson, Profile
│       ├── features/            # editor, challenge, progress, hints
│       ├── components/          # shared UI
│       ├── services/            # API client
│       └── styles/
└── backend/
    ├── manage.py
    ├── config/                  # settings, urls, ASGI/WSGI
    ├── apps/
    │   ├── accounts/
    │   ├── learning/            # tracks, lessons, challenges
    │   ├── submissions/         # attempts and validation results
    │   └── progress/
    └── requirements.txt
```

Это целевая структура, не требование создавать все папки заранее. В первой волне создаётся только минимальный каркас, нужный для запуска.

### Основные данные / Core entities

- `Track`: HTML, CSS, JavaScript или Python.
- `Lesson`: порядок, название, краткая цель и объяснение.
- `Challenge`: тип задания, инструкция, стартовый код, критерии проверки и подсказки.
- `Attempt`: код/ответ, статус проверки, время и связанный пользователь (если есть аккаунт).
- `Progress`: последний завершённый урок и агрегированный прогресс по треку.

Содержимое заданий на старте можно хранить в простых fixtures/JSON/seed data; не строить сложную CMS до проверки учебного цикла.

### Поток выполнения задания / Challenge flow

1. React запрашивает задание у API.
2. Ученик редактирует код и запускает локальный предпросмотр или отправляет ответ на проверку.
3. Frontend показывает результат и конкретную обратную связь.
4. Backend сохраняет попытку и прогресс; проверка выполняется только для поддерживаемого безопасного типа задания.
5. При успехе открывается следующий шаг; при ошибке предлагается подсказка соответствующего уровня.

## 6. Безопасность и обязательный аудит / Security and mandatory audit

Практические правила и release gate приведены в [`SECURITY.md`](SECURITY.md). Любая функция исполнения кода или сохранения пользовательского ввода проходит отдельное ревью до включения.

Security review — обязательный этап разработки и условие любого публичного релиза. Приложение обучает программированию и принимает недоверенный ввод, поэтому безопасность проектируется до запуска редакторов и проверки кода.

### Основные угрозы и меры / Threats and controls

- **Stored/reflected/DOM XSS:** экранировать пользовательские данные по контексту; не рендерить пользовательский HTML как доверенную разметку; не использовать опасные HTML-вставки без строгой очистки; CSP как дополнительный слой.
- **XSS в учебном предпросмотре:** запускать HTML/CSS/JS только в iframe с `sandbox` без `allow-same-origin` и без ненужных разрешений; использовать отдельный origin для preview при возможности. Для sandboxed документа с opaque origin одной проверки `event.origin` недостаточно: проверять `event.source`, схему сообщений и идентификатор запуска; при отдельном origin проверять его точное значение дополнительно.
- **SQL injection:** использовать Django ORM и параметризованные запросы; не строить SQL конкатенацией строк; проверять любые raw SQL участки отдельно.
- **CSRF, auth и доступ:** включить CSRF-защиту для cookie-auth; проверять права на каждый объект и действие на сервере; не доверять user ID/role из клиента; ограничить частоту входа и чувствительных операций.
- **Валидация:** валидировать тип, размер и диапазон входных данных на backend; frontend-валидация нужна для UX, но не является защитой.
- **Загрузка файлов:** если добавится, ограничивать тип/размер, генерировать безопасные имена, хранить отдельно от исполняемых файлов и проверять права доступа.
- **Python runner:** никогда не выполнять присланный Python в Django-процессе. Для исполнения нужен изолированный runner с лимитами CPU/памяти/времени, ограничением сети/файловой системы, одноразовой средой и очисткой после каждого запуска. До реализации runner не принимать произвольный Python на сервер.
- **Секреты и зависимости:** секреты только в окружении/secret store; исключить `.env` из Git; фиксировать зависимости и проверять известные уязвимости до релиза.
- **Ошибки и логи:** не показывать stack trace/секреты пользователю; не записывать пароли, токены и полный приватный код в логи без необходимости.

### Обязательный security gate перед релизом / Release security gate

Перед каждым публичным релизом команда выполняет документированный аудит: threat model и перечень точек ввода; проверки XSS/инъекций/CSRF/авторизации/валидации; проверка sandbox и runner (если он есть); анализ зависимостей и секретов; проверка production settings/HTTPS/CSP/cookies; просмотр логов и ошибок; устранение всех критических и высоких находок; повторная проверка исправлений. Релиз блокируется при открытых критичных/высоких проблемах либо если аудит не выполнен. Результат записывается в `docs/security/` или отдельном release checklist без публикации эксплойтных деталей, секретов или персональных данных.

### Безопасность в каждом PR

Автор PR указывает новые точки ввода/вывода и проверку их безопасности. Изменения авторизации, рендеринга пользовательского контента, code runner, загрузок и API требуют отдельного ревью участником, который не писал эту часть. Security-аудит перед релизом дополняет, но не заменяет безопасные практики в ежедневной разработке.

**EN.** Security review is mandatory for every public release. The app accepts untrusted input and teaches code, so security must be designed before adding editors and code execution. Escape user content by context, avoid rendering user HTML as trusted markup, use CSP as defense in depth, and isolate previews in a sandboxed iframe without unnecessary permissions. Use Django ORM/parameterized queries, enforce server-side authorization per object/action, protect cookie-authenticated requests from CSRF, validate input on the server, and keep secrets out of Git and logs. Never execute submitted Python in the Django process. Any Python runner requires a disposable isolated environment with strict CPU, memory, time, network, and filesystem limits. Before every public release, document a threat model and review XSS, injection, CSRF, authorization, sandbox/runner, dependencies, secrets, production settings, and error/log handling. Fix and recheck all critical/high findings; block the release if the audit is incomplete or such findings remain.

## 7. UX и визуальный стиль / UX and visual direction

- Визуальный ориентир — Figma Make «Build Coding Adventure»: тёмный фиолетовый игровой интерфейс, главная с картой миров, четыре мира HTML Island, CSS Kingdom, JavaScript City и Python Universe, экран миссии с целью, подсказкой, редактором и результатом. Использовать игровые образы для объяснения реального кода.
- Макет сверён как референс. Его прежняя разбивка заменена решением COUnT: 7/7/7/7 + 1 = 29. В нём также есть карта, playground, quests, leaderboard, achievements, inventory, profile, настройки и регистрация. Это карта возможного интерфейса, а не готовые функции или обязательный объём первого релиза.
- На экране задания три понятные зоны: цель и подсказки; редактор; результат/проверка.
- Цветовые метки отделяют языки, но сохраняют общую систему компонентов.
- Прогресс показывается как завершённые навыки и проекты, а не только очки.
- Мобильная версия должна позволять читать урок и видеть результат; полноценное редактирование удобнее на широком экране.
- Доступность: клавиатурная навигация, контраст, подписи ошибок, масштабируемый текст.

## 8. Что пока не решено / Open decisions

Эти вопросы не блокируют старт архитектурных документов, но их надо закрыть до реализации соответствующих функций:

1. Нужны ли аккаунты в первой демонстрации или начать с гостевого режима?
2. Какой редактор использовать (простые `textarea` сначала или CodeMirror/Monaco позже)?
3. Как именно будет исполняться Python: локально в браузере в отдельном worker или в отдельном изолированном runner-сервисе? Решить после threat model.
4. Первый язык интерфейса и озвучки: русский, армянский или английский?
5. Для первой версии курса выбрать видео, анимации или смешанный формат?
6. Как организовать совместное прохождение/peer review после одиночного MVP?
7. Количество уже зафиксировано: 7/7/7/7 + 1 = 29. Детальную спецификацию final-01 подготовить в будущей волне; текущая концепция не является утверждённым содержанием.

## 9. English summary

Easy Learn is a full-stack beginner learning platform for HTML, CSS, JavaScript, and Python. Its core loop is a short explanation followed by a real coding action, immediate feedback, progressive hints, and a small next step. HTML challenges focus on semantic structure; CSS challenges reproduce visual targets; JavaScript challenges add behavior and debugging; Python challenges solve small logic and data problems. React with Vite and plain JavaScript powers the platform UI; Django REST Framework provides the API and learning data; SQLite stores initial data. Reassess PostgreSQL before public launch based on concurrent writes and deployment needs. Learner HTML/CSS/JS runs in a sandboxed preview. Untrusted Python must never run inside the Django process; use non-executing exercises initially and an isolated runner later. Build a thin MVP around a few high-quality challenges before expanding content or adding multiplayer features.

### Product and learning loop

The product is for beginners. Every challenge follows the same loop: **goal → short example → code action → check → explanation or progressive hint → next step**. Game mechanics must map to a real learning action. For example, opening a door means writing a condition and observing how it changes the outcome; the learner should not just click a game button.

| Track | Challenge format | What the learner writes |
|---|---|---|
| HTML | Assemble a page or repair broken markup | Semantic tags, attributes, nesting, forms, and page structure |
| CSS | Recreate a visual reference; use CSS Battle as inspiration only | Selectors, properties, box model, flexbox/grid, responsive styles |
| JavaScript | Make an interface interactive or debug a short snippet | Variables, conditions, loops, functions, arrays/objects, DOM, events |
| Python | Solve a small expedition/logistics problem and debug it step by step | Input/output, types, conditions, loops, functions, collections, basic algorithms |

An integrated mini-portfolio can combine the tracks: HTML provides structure, CSS styles it, JavaScript adds a filter or toggle, and Python solves a separate data-processing exercise or is used later for server-side work.

### MVP and later phases

The future MVP includes four track pages, short video/animated courses and seven missions per track, a safe editor/check flow, hints and progress. One cross-track final mission brings the total to 29 (7/7/7/7 + 1). Only the shell and health endpoint exist in Wave 0; the learning flow and final mission are not implemented.

Later phases can add more lessons, integrated projects, profile/achievements, peer review, and a safe Python runtime. Do not run learner-provided Python directly inside Django. Early Python challenges can use expected-output or reasoning tasks; execution can be added later in an isolated worker or runner.

### Architecture and repository layout

Use React with Vite and plain JavaScript for the platform interface, Django REST Framework for accounts/content/attempts/progress APIs, and SQLite for initial persistent data. React is the platform technology; beginner lessons still teach plain HTML, CSS, and JavaScript rather than requiring React.

- **Frontend:** routes, track and challenge pages, editor, preview, hints, progress UI, API client.
- **Backend:** accounts, track/lesson/challenge catalog, attempts, validation results, progress, and admin editing.
- **Database:** users, tracks, lessons, challenges, test cases, attempts, and progress.
- **Execution boundary:** render HTML/CSS/JS in a sandboxed iframe with a restricted messaging protocol. Keep untrusted Python out of the Django process.

Suggested folders are `frontend/src/{app,pages,features,components,services,styles}` and `backend/{config,apps/accounts,apps/learning,apps/submissions,apps/progress}`. This is the target layout, not a requirement to create every folder in the first commit. Keep challenge content in simple fixtures or seed data until the learning flow is validated; do not build a CMS prematurely.

### Challenge request flow

1. React requests a challenge from the API.
2. The learner edits code and runs a local preview or submits an answer for checking.
3. The frontend displays the result and specific feedback.
4. The backend records the attempt and progress; validation only runs for supported, safe challenge types.
5. A successful attempt unlocks the next step; an unsuccessful one offers a hint at the appropriate level.

### UX and open decisions

Use the Figma Make Coding Adventure visual direction: a dark purple adventure UI with four worlds and mission screens. A challenge page should have three clear areas: goal and hints, editor, and result/check. Show progress as completed skills and projects, not only points. Support keyboard navigation, readable contrast, clear error labels, and scalable text. Reading lessons should work on mobile; editing is optimized for wider screens.

Before implementing dependent features, the team should decide whether the first demo needs accounts or guest mode, which editor to start with, whether Python begins with non-executing exercises or an isolated runtime, the first UI language, and when peer/team review should be introduced.

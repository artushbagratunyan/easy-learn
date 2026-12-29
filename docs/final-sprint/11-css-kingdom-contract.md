# FINAL-04A — CSS Kingdom: единый контентный и security-контракт

**Статус: APPROVED.** COUnT явно утвердил весь пакет на HEAD
`16aa445ab9a77ef45a5287547cbca6212875637d` и разрешил FINAL-04B в той же ветке/PR #44.
Рубрики, конечные домены и security-границы ниже не изменены. Реализация и
доказательства: [FINAL-04B report](13-css-kingdom-implementation.md). Повторного
согласования отдельных миссий не требуется.
Ручные PC/physical Android проверки текущей фазы — **NOT RUN (owner-deferred)**,
не PASS; повторно не запрашиваются. Автоматический regression не заменяет их.

## 1. Фактическая база и границы

- Проверены remote refs и GitHub metadata: PR #42 merged в dev как
  `ce4a19e1a1279dfd025a46b58947947ce48208ed`; PR #43 merged dev → main как
  `65cd96b32114ce9ecb8004b58514990512bccf1e`.
- Актуальный `origin/dev`: `746c18e5c44f2e9c4b538829d09cda8033c6c0bb`;
  `origin/main`: `65cd96b32114ce9ecb8004b58514990512bccf1e`.
  `feature/final-sprint-04` создана от этого dev; main не меняется этой работой.
- Исходная локальная ветка FINAL-03 оставалась на `0ec5b35`; dev теперь содержит
  merge и два последующих milestone-docs коммита. Это ожидаемое продвижение,
  а не потеря runtime. Исторические слова «Draft/unmerged» в старом PR/report
  не отменяют актуальное merged metadata. Старый roadmap FINAL-01 с 6/29 и
  23 отсутствующими миссиями — исторический; фактически реализовано **10/29**,
  отсутствует **19**. HTML Island действительно **7/7**, CSS Kingdom — **1/7**.
- После будущей реализации/публикации шести CSS цель станет **16/29**, CSS 7/7.
  В этом документационном PR счёт остаётся **10/29**.

Прочитаны AGENTS/TASK/README/ARCHITECTURE/SECURITY, readiness/roadmap/FINAL-02
контракт/FINAL-03 report, `intro_checks.py`, `validators.py`, `registry.py`,
`publish_intro_missions`, publication/progress и frontend preview/capabilities.
Существующий `css-01/v1` проверяет только .portal background/radius маленькой
специальной regex-грамматикой. Это историческое исключение сохраняется буквально:
никакой замены validator, значения цели, content_version, prerequisite html-01,
PK/Completion или `css_portal`. Его `IntroPreview` принимает лишь ограниченные
цвет/число радиуса; новый профиль не расширяет этот путь.

Источники проекта: [контракт FINAL-02](06-content-contract.md),
[HTML report](10-html-island-implementation.md),
[Figma inventory](../design/figma-feature-inventory.md),
[принятая presentation system](../presentation-v1.md).
HTML-шаблоны, задания, тексты и вымышленные имена этого пакета созданы для Easy
Learn. Чужие учебные задания/иллюстрации не копировались; новых assets нет.
Историческое авторство/лицензии Figma, artwork и прежнего контента не меняются.

## 2. Одно ревью всех шести миссий

Ниже сводная таблица из шести JSON — это точные краткие варианты
CSS, не псевдокод. Полные теория, HTML, hints, public/private criteria, AST-домены,
reference, тестовые строки, визуальные и mobile требования находятся в JSON.

| Миссия и конкретная задача | Starter | Эталон | Validator | Preview и ограничения |
| --- | --- | --- | --- | --- |
| [CSS-02 Контуры острова](../learning/final-04/css-02-v1.json) — Карточка: содержимое180, padding16, border2. | `.island-card { width: 140px; padding: 0; border: 1px solid #6d28d9; }` | `.island-card { width: 180px; padding: 16px; border: 2px solid #6d28d9; }` | AST box model / exact IR; v1; prereq css-01 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; одно правило, без at-rules. |
| [CSS-03 Карточки команды](../learning/final-04/css-03-v1.json) — Три карточки одним классом: фон, углы, padding. | `.team-card { background-color: #ffffff; border-radius: 0; padding: 8px; }` | `.team-card { background-color: #ede9fe; border-radius: 16px; padding: 16px; }` | AST class/property IR; v1; prereq css-02 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; одно правило, без at-rules. |
| [CSS-04 Типографика карты](../learning/final-04/css-04-v1.json) — Два абзаца: 18px / 600 / 1.5. | `.map-text { font-size: 16px; font-weight: 400; line-height: 1; }` | `.map-text { font-size: 18px; font-weight: 600; line-height: 1.5; }` | AST typography IR; v1; prereq css-03 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; одно правило, без at-rules. |
| [CSS-05 Гибкая команда](../learning/final-04/css-05-v1.json) — Три участника в строку, gap12. | `.team { display: block; flex-direction: column; gap: 0; }` | `.team { display: flex; flex-direction: row; gap: 12px; }` | AST Flex IR + fixture oracle; v1; prereq css-03 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; одно правило, без at-rules. |
| [CSS-06 Сетка сокровищ](../learning/final-04/css-06-v1.json) — Шесть ячеек: 3 колонки × 2 ряда. | `.treasure-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 0; }` | `.treasure-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; }` | AST Grid IR + fixture oracle; v1; prereq css-05 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; одно правило, без at-rules. |
| [CSS-07 Остров на телефоне](../learning/final-04/css-07-v1.json) — ≤600px одна колонка; ≥601px три. | `.treasure-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; } @media (max-width: 600px) { .treasure-grid { grid-template-columns: repeat(2, 1fr); } }` | `.treasure-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; } @media (max-width: 600px) { .treasure-grid { grid-template-columns: repeat(1, 1fr); } }` | AST base/media IR + 600/601 oracle; v1; prereq css-04, css-05, css-06 | Fixed HTML, finite enum stylesheet/hash, empty sandbox; no URLs/escapes/important; ровно один media600. |

**Полученное решение COUnT:** единым пакетом утверждены CSS-02–07/v1 из шести JSON,
точные рубрики/допуски, конечный IR, fixed-template/hash-only CSS preview,
threat model и план FINAL-04B. Ответ получен на HEAD16aa445; пакет APPROVED.
Утверждение не означает автоматического merge, публикации или release.

## 3. Педагогический порядок и зависимости

| Миссия | Требуется сервером | Что новое | Что уже дано |
| --- | --- | --- | --- |
| 02 | css-01 | content-box, width/padding/border; внешняя ширина 216px | Один выданный класс и HTML, цветовая запись из 01 |
| 03 | css-02 | Один класс выбирает три элемента; повторное применение | Все три свойства уже знакомы по 01/02 |
| 04 | css-03 | font-size/font-weight/unitless line-height | Готовые абзацы и общий класс |
| 05 | css-03 | Flexbox, направление, gap | Готовые участники, без требования типографики из 04 |
| 06 | css-05 | Grid, равные fr-колонки, repeat | Контейнер, display и gap из 05 |
| 07 | css-04,css-05,css-06 | Только один max-width media query | Полная базовая сетка уже в starter; меняется узкое исключение |

Не добавляется линейная зависимость 05 от 04: это изменило бы принятый граф.
Объяснение box model в 02 честно использует content-box: 180+2×16+2×2=216px.
`box-sizing:border-box` в этой миссии запрещён; у остальных платформенных карточек
box-sizing задан в immutable fixture, не является скрытой задачей ученика.
CSS-07 использует границу **600 включительно**; 601 — уже широкая раскладка.

## 4. Формат пакета и public/private граница

`docs/learning/final-04/css-02-v1.json` … `css-07-v1.json` — **документы проекта**,
не runtime fixtures. Внешние `approval_status`/`runtime_status` явно PROPOSED /
NOT_IMPLEMENTED_NOT_PUBLISHED. `mission` использует существующие поля публичного
API; будущий `check_type=css_structure` пока не зарегистрирован. version=1,
track=css, lesson=css-foundations («Первые стили»), order=2…7.

`reference_solution`, `private_criteria`, `grammar`, `preview.stylesheet_css`,
state-map и `test_cases` не сериализуются публичным Challenge API целиком.
Серверный whitelist PUBLIC_FIELDS сохраняется. Fixed HTML/renderer manifest
будет developer-owned frontend ресурсом, выбранным только по id/version, а не
DB-HTML или произвольному полю запроса. Read-only HTML показывается как текст;
ученик редактирует CSS. Теория/цели/список целевых значений публичны, ни один
секретный критерий не меняет опубликованное задание. Эталон не отдельное API-поле.

## Общая грамматика v1

1. UTF-8 code ≤32768 bytes / JSON body ≤65536 bytes — прежний HTTP413 guard.
   Внутри: ≤2048 lexical tokens, совокупная глубина `{([` ≤4, ≤16 declarations,
   ≤2 qualified rules, ≤1 media rule; comments суммарно ≤2048 bytes.
   Для 02–06 допустимо ровно одно правило без at-rules. Для 07 — базовое правило
   и одно следующее media с одним внутренним правилом. Лимит — верхняя граница,
   точная форма проверяется отдельно. При 32769 bytes — 413, не Attempt.
2. Перед библиотекой — линейный ограниченный lexical preflight: контролирует
   comments, явное закрытие delimiters, глубину/счётчики, запрещённые NUL/control,
   backslash и `<`. Это не CSS validator и не regex-разбор stylesheet. Кавычки /
   строки вне comments запрещены: ни одной разрешённой конструкции они не нужны.
   Unicode разрешён в comments; селекторы/имена/единицы v1 — ASCII. Любой backslash,
   включая escape/продолжение строки и backslash в comment, отвергается явно.
   Не завершённые comment/block/function и восстановление EOF не принимаются.
3. Server: **tinycss2**, затем собственная проверка типов AST/tokens/allowlist.
   `parse_stylesheet` и `parse_blocks_contents`; любые ParseError, вложенные
   неизвестные блоки, неправильные токены — отказ всего решения. Библиотека
   сама не проверяет смысл CSS-свойств; это обязанность нашего IR validator.
   Client: **CSS Tree** AST + те же домены; `Raw`, recovery и callback parse errors
   не принимаются. Ни на одной стороне нет `eval`, CSSOM learner insertRule,
   браузерного CSS execution на сервере или regex для произвольного CSS.
4. Селектор — один точный ClassSelector из JSON, с учётом регистра имени класса;
   только внешние whitespace/comments. Внутренний whitespace после точки не
   «склеивается». Никаких `*`, tags, #id, selector lists, combinators, :pseudo,
   attributes, nesting `&` или namespaces. Классы `.team` и `.TEAM` различаются.
5. ASCII property/keyword/unit names case-insensitive; канонизация lower-case.
   Только свойства и **конечные canonical_values** соответствующего JSON.
   Не любое CSS-валидное значение допустимо в учебном v1; список вариантов
   показывается рядом с теорией. Новые значения требуют content review/version.
   Background alias допустим только в 03; background и background-color вместе
   — duplicate после канонизации. Любое повторение свойства (даже одинаковое),
   повторение правила и `!important` запрещены, последнего-победителя нет.
6. px_number: неотрицательная десятичная запись, ≤8 numeric characters, без знака
   и экспоненты; не более двух знаков после точки, значение из конечного списка.
   `0180px`/`180.0PX` → `180px`; дробные px вне списка отклоняются. Только нулевой
   px может быть unitless `0`/`0px`; ненулевые px не unitless. font-weight — числовой
   integer 400/600/700, line-height — unitless 1/1.5/1.75; 18px line-height не входит.
   HEX — ровно 6 цифр из списка, case-insensitive. #fff/rgb()/hsl()/currentColor
   в новых миссиях не поддерживаются. Прежний rgb в css-01 не меняется.
7. Border — три токена: разрешённый px, keyword solid, разрешённый HEX6.
   Любая перестановка shorthand-токенов вне этого v1-порядка отклоняется честно.
   Grid — `repeat(N,1fr)` или N отдельных `1fr`; N=2/3 в базовых 06/07,
   N=1/2 только в media07. `1.0fr` нормализуется к 1fr. Все токены должны быть
   употреблены; неизвестный хвост, minmax/subgrid/auto-fill/auto-fit не проходят.
8. Единственный at-rule — media07, ровно `(max-width: 600px)`, без query list,
   and/or/not, диапазонов, orientation или вложенных media. Пробелы/comments,
   ASCII case и эквивалентное число 0600.0px допустимы. В media только columns.
   Все @import/font-face/charset/supports/container/keyframes/layer/property/
   page/namespace и любые другие at-rules запрещены, включая deprecated hacks.
9. Запрещены URLToken, BadURL/String, url(), var(), env(), attr(), calc(),
   image-set(), expression(), paint(), data:, blob:, remote/local file refs,
   custom properties, vendor properties, CSS animations/transitions, position,
   filters, generated content, cursor/content/list/background images. Разрешённая
   функция только repeat в указанном Grid-поле. Нет ссылок на чувствительные
   данные, локальные шрифты или внешний ресурс. Не делать «санитайзинг» удалением
   плохого фрагмента и зачётом оставшегося: ошибка → весь ввод отклонён.

Комментарии, порядок declarations, whitespace и последняя semicolon не меняют
правильность. Позволенные неверные starter значения дают safe complete IR,
который можно показать без PASS. Отсутствующее свойство/неполная форма даёт
placeholder, а не придуманное значение браузера. Сначала complexity/syntax и
безопасность, затем selector/properties/media completeness, затем target IR.
При нескольких неверных target-значениях feedback стабилен по порядку
private feedback criteria; для starter07 при правильной базе — media.
Изменение свойства внутри media классифицируется media, не общей base properties.

Каждый JSON задаёт готовые `feedback_messages` и `game_scene` initial/success
тексты. Сообщения fixed/escaped, не выводят raw source или внутренности парсера.
Платформенный illustration_key css сохраняет принятую графику; сцену успеха
включает только server Attempt/Completion, без XP/награды. В конечных доменах
105 полных safe IR combinations: будущий compiler проверяется exhaustively,
включая заведомо неверные, но безопасные стартовые состояния.

## 6. Server-authoritative проверка Flex/Grid/responsive

Request сохраняет `{code, content_version}` и Idempotency-Key. Никакие client IR,
passed, геометрия, widths/screenshots или owner не принимаются. Registry пары
(`css-02`…`css-07`,1) выбирает доверенный parser/rubric после будущего утверждения.
IR содержит exact selector, канонические property enum values, base/media scope
и breakpoint. Все declarations должны присутствовать один раз. Equality target
IR присуждает Completion сервером, иначе текстовая обратная связь.

Flex05: display flex + row + gap12 гарантируют одну строку трёх фиксированных
64px детей с прежним DOM order; без order/wrap/shrink/override. Grid06: display
grid + три равных 1fr + gap12 дают 3×2 для шести детей. Responsive07: base3,
единственный более поздний max-width600 override1; это две известные ветви
без произвольного cascade. Сервер не обязан запускать headless browser на каждый
Attempt: доказательство ограничено этим языком/fixture и проверяется серверным IR.
Нельзя называть это проверкой произвольного CSS или доверять frontend computedStyle.

Browser CI независимо проверяет **developer-owned fixtures**: computed style,
border-box216, font18/weight600/line27, DOM order, gap12, равные ширины колонок,
3×2/1×6 и overflow. Для 07 обязательно 320/390/600/601/768/1024 CSS px с допуском
округления ±1px. Несоответствие IR геометрии — blocker реализации manifest;
не повод ослабить серверный target или принять client pixels.

## 7. Preview: фиксированная таблица стилей, а не learner CSS

Точное решение architecture approval: **finite IR → enum атрибуты platform wrapper
→ фиксированный HTML + неизменный stylesheet с CSP hash в отдельном iframe**.
Это намеренно ограниченная схема, точно отображающая весь разрешённый v1-домен.
Более широкий CSS outside-domain отклоняется, а не имитируется.

- В каждом JSON есть полный `stylesheet_css`, его SHA-256/base64 и maps числовых
  state attributes. Байты stylesheet одинаковы для starter/reference/любого IR
  одной миссии. Никакого learner source, фрагмента AST или произвольной строки
  в style.textContent, style attr, insertRule, React style или глобальном CSS.
- Client parser возвращает только полную typed finite IR. Builder берёт значения
  из manifest и добавляет к собственному wrapper enum-index attributes (`"0"`,
  `"1"`, `"2"`), не CSS-строки. Теги, тексты и классы fixed HTML не меняются.
  Неверный индекс/mission/version/profile — placeholder. `data-theme` только
  platform enum light/dark. Learner не управляет DOM-шаблоном или CSP.
- srcdoc состоит из платформенных doctype/meta CSP/одного style/фиксированного
  body. Style bytes берутся только из reviewed manifest без изменения пробелов,
  CRLF, minification или добавления newline; hash проверяется build/test.
  Ошибка digest → placeholder. Hash считается над UTF-8 содержимым без style tags.
- Пустой sandbox, no-referrer, no allow-scripts/same-origin/forms/popups/downloads/
  top-navigation. CSP из JSON: default/script/img/font/connect/media/object/frame/
  worker/manifest none; base-uri/form-action none; style-src(-elem) **только один
  фиксированный hash**, style-src-attr none. Ни unsafe-inline, ни unsafe-eval,
  blob/data, внешнего CSS или dynamic learner hash. Нет нового server endpoint.
- **HTML preview остаётся byte-for-byte с прежним style-src none и CSP.** Новый
  CSS profile отдельный, не fallback старого HTML/intro. До отдельного security
  gate никакой общей «универсальной» функции style rendering.
- srcdoc также ограничен родительской CSP. Если deployment parent запрещает
  inline styles, reviewed static hashes manifest должны быть разрешены в его
  style-src/style-src-elem (на точных байтах), либо CSS preview остаётся BLOCKED.
  Это разрешение только фиксированных платформенных styles, не произвольного
  inline CSS. Не менять HTML iframe CSP и не добавлять unsafe-inline как fallback.
  Суммарные HTTP/meta политики тестируются AND-совместно; layout без применения
  stylesheet не выдавать за рабочий preview.

См. обязательный [threat model](../security/final-04-css-threat-model.md).
Документационные источники: [tinycss2 API](https://doc.courtbouillon.org/tinycss2/stable/api_reference.html)
(низкоуровневый разбор и ошибки, не semantic property validator),
[CSS Tree](https://github.com/csstree/csstree) (AST/tokenizer),
[CSP style hashes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src),
[iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe).
Кандидаты для будущего lock review: tinycss2 API 1.5.1, CSS Tree manifest 3.2.1
(MIT); это исследовательский snapshot, не установленные зависимости этого PR.
Перед добавлением — Python3.14/Node24 compatibility, license/transitive inventory,
hash locks и dependency audit. Version replacement не может менять контракт молча.

## 8. UX, Figma Make и доступность

Сохранить принятую карту миров/artwork, shell, breadcrumbs, палитру и typography
из Figma-derived presentation; новый прототип дизайна не требуется. CSS Kingdom
показывает реальные оформленные карточки/команду/сетку из manifest, не выдуманные
XP/награды. Live preview говорит «Ограниченная схема, завершение — по серверу».
World success/continuation меняются только от accepted Attempt, не парсера клиента.

02–04: компактный editor 5–12 rows, одна цель. 05–07: 9–20 rows и более широкий
desktop editor; на телефоне editor на всю ширину. В панели задания нет nested
scroll; страница прокручивается одна, внутри может скроллиться только сам код.
Check находится после editor, достижим Tab и scroll при simulated keyboard460px;
никаких fixed overlays, закрывающих кнопки. Видимый фокус, цель ≥44px, feedback
текстом/aria-live без сообщения на каждый символ. Hints открываются последовательно
и объясняют concept/property, не вставляют полный reference.

Light/Dark применяются platform theme enum; цвета карточек сохраняют читабельность.
Fixture не анимирован, shell учитывает reduced motion. DOM order не меняется
Flex order/Grid placement; нет цвета как единственного носителя результата.
Frame имеет доступное название/описание и не перехватывает Tab editor→Check.

В CSS07 показывать **фактическую ширину iframe в CSS px**, не ширину телефона.
Desktop presets320/768 ограничены доступной шириной; на узком экране нельзя
обещать 768px, показывая 280px. Если preset не помещается, подписать фактический
размер и показать широкое ожидание текстом; не масштабировать текст до нечитаемости.
Для фиксированных templates заданы высоты iframe02–07: 260/360/300/280/380/440px.
При ширине ≥240px они вмещают допустимые схемы; внутренний preview-scroll не
требуется и проверяется отдельно от editor. Ниже 240px — текстовое описание и
честный label, без уменьшения текста/фиктивного широкого live preview.
No page overflow при 320/390px, обе темы, browser zoom и reduced height. Полный
a11y/physical ergonomics review остаётся отдельным gate; owner-deferred не PASS.

## 9. Проверки, статус и передача реализации

Шесть JSON содержат **36 positive / 60 negative** точных примеров плюс общий
security corpus threat model. Это **спецификации, не выполненные runtime tests**.
В FINAL-04A новые parser/capability/publication отсутствовали. В FINAL-04B
они реализованы и проверяются отдельно; актуальные результаты в report13.
Документационные примеры сами по себе не являются runtime evidence.

Отдельно выполнен изолированный research probe на статических кандидатных fixtures
в Edge/Chromium engine 159.0.4402.78: **25 checks PASS** (21 fixture/viewport config
+ 4 CSP cases). Подтверждены hash-only styles, border-box/типографика/Grid boundary,
opaque parent/storage isolation и ноль HTTP requests, запрет unhashed style;
parent style-none блокирует child hash, fixed parent hash допускает только
платформенный style, HTML child style-none сохраняет запрет. Это **не проверка
CSS parser или доступности шести runtime-миссий**. Вариант через page.setContent
закрывал browser context; завершённый probe использует отдельный локальный file
document, без API/DB/публикации. Источник и воспроизводимость:
[research helper](../learning/final-04/research/preview-architecture-probe.mjs).

Применимые repository checks и точный HEAD/CI: [план и журнал](12-css-implementation-plan.md).
Утверждение получено; **FINAL-04B** реализуется по этим exact data и gate.
PR не начинает FINAL-05 и не разрешает merge/tag/release.

## Публичность grading material

Имена `private_criteria` и `reference_solution` не означают секретность: эти
материалы доступны в публичном репозитории. Их исключение из API и app bundle
уменьшает payload и сохраняет контракт ответа, но не обеспечивает confidentiality
или anti-cheat. Сервер защищает принадлежность/version/Completion, а не доказывает
самостоятельность изучения; копирование опубликованного корректного решения возможно.

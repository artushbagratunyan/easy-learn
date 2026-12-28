# EASY-LEARN-FINAL-03 — HTML Island: HTML-04–07

Это подготовленное следующее задание после приёмки FINAL-02. Оно **не выполняется**
в рамках Final Review PR #41. Модель: GPT-6.1 Sol High; автоматически не менять.

## Вход и разрешения

Репозиторий: artushbagratunyan/easy-learn. FINAL-02: PR #41, приёмка PC и
физического POCO X6 Pro/HyperOS 3/Firefox — owner-reported PASS; C-01–C-04
явно утверждены 28.12.2026. Точные версии мобильного Firefox/Android не сообщены.
Контракты: [06](06-content-contract.md), [07](07-html-04-specification.md),
[08](08-release-scope.md), доказательства/ограничения — [05](05-pilot-acceptance.md).

Перед началом проверить, что PR #41 **разрешён владельцем и фактически слит**
merge-коммитом в dev; его HEAD/merge SHA и hosted CI актуальны. Если разрешения
или merge нет — не выполнять их самостоятельно. В текущем Final Review такого
разрешения не дано. После получения нового задания создать
`feature/final-sprint-03` от свежей dev и записать исходный SHA.
Не стартовать реализацию на старом dev, в main или поверх несогласованных правок.

## Цель и объём

Довести HTML Island до семи реальных, последовательно открываемых миссий:
существующие HTML-01/v2 и HTML-02/03/v1 сохранить; добавить HTML-04–07.
Ожидаемый общий runtime после публикации в согласованном окружении:
**10/29 = 7 HTML + CSS-01 + JavaScript-01 + Python-01**. Остальные 19 остаются
не реализованными; цель A — 29/29 не сокращается.

Не реализовывать CSS/JS/Python-02–07, final-01, accounts/claim, XP/rewards/ranks,
новый глобальный дизайн, CMS или произвольные runners. Сохранить React/Vite JS,
Django/DRF и SQLite, авторство/историю/иллюстрации/лицензии.

## 1. Проверка исходного состояния

- Прочитать AGENTS.md, README, TASK, ARCHITECTURE, SECURITY, актуальные security
  reports и принятые контракты. Проверить git status, refs, текущие CI/review.
- Сопоставить registry, approved payload, capabilities, parser/preview profiles,
  публикацию и existing Completion. Проверить baseline шести миссий.
- Работать с disposable SQLite. Перед любым согласованным изменением существующей
  БД — согласованный backup/key и проверка восстановления. Не удалять/пересоздавать
  пользовательскую БД и не обходить publication refusal через force seed.

## 2. HTML-04/v1 — реализовать утверждённый контракт

Повторное утверждение C-03 в прежнем объёме не требуется. Точные значения:

```html
<h1>Путеводитель</h1>
<a href="/worlds/html">Открыть HTML Island</a>
<img src="/learning-assets/html-04/island-map-v1.svg" alt="Карта острова: тропа от берега к маяку.">
```

Prerequisite html-03; отдельные validator/capability/profile для версии 1.
Теория, starter, hints, rubric и P01–P06/N01–N17 из 07 — входные материалы.
Публичный payload не содержит приватного эталона/правил или клиентского passed.

- Реализовать bounded HTML5 fragment/tokenizer validation: точные три элемента,
  порядок/тексты, разрешённые атрибуты, explicit a closure, void img, duplicate
  attr rejection, normalisation и лимиты из 07. Не обращаться по learner URL.
- Перенести утверждённую схему по каноническому пути; фиксировать manifest,
  MIME и SHA-256 canonical UTF-8/LF:
  `0e7633e8a01cdab826e1c8272d301c9a7da532c674c84f1369490cf2af117aa4`.
  CC0-1.0 относится только к этой схеме, не к остальному artwork проекта.
- Реализовать принятый **схематический** preview: точная typed model,
  developer-owned fixed asset, escaped alt/text, отдельный platform Link с
  константным адресом. Подпись объясняет ограничение представления.
- Существующий iframe сохраняет пустой sandbox, `img-src 'none'` и строгую CSP.
  Learner img/a не попадают в trusted DOM/активную навигацию. Не добавлять
  allow-scripts, allow-same-origin, wildcard/data/blob sources ради результата.
- Проверять сеть: ни одного запроса на адрес из learner source, ни SSRF,
  top navigation, popup/download, parent DOM/cookie/storage access.

## 3. HTML-05–07 — полный контент до реализации каждой миссии

C-02 утверждает цели и зависимости, но не отсутствующие точные рубрики.
На базе Learning Reset подготовить для каждой mission/version: beginner theory,
starter, точную инструкцию, 1–3 hints, эталон, публичные/приватные criteria,
positive/negative cases, version, prerequisites, preview/accessibility/asset rules.
Получить отдельное содержательное подтверждение COUnT новых подробных материалов
**до** реализации/публикации соответствующей миссии. HTML-04 можно делать независимо.

| Миссия | Цель / зависимость | Обязательные проектные проверки |
| --- | --- | --- |
| html-05 Карточка исследователя | Группировка div; html-04 | Точные непосредственные h2/p/p, nesting/depth, explicit closure, отсутствие посторонних attrs/text |
| html-06 Семантический маяк | header/main/footer; html-05 | Один main, заданные children/порядок, заголовки/список, safe scoped preview |
| html-07 База исследователя | Целый HTML-документ; html-01–06 | doctype/head/body/title/charset, семантика/списки/карточка, только approved local resources; точные тексты/assets согласовать |

Не возвращать старую сложную html-01 и не переносить старые form/runners цели
из исторического Wave 0 поверх принятого Learning Reset. Не менять смысл/версию
уже опубликованных 01–03 без доказанной причины и отдельного content review.

## 4. Публикация, unlock и progress

- Новые approved JSON и registration должны быть согласованы на frontend/backend.
  До наличия validator и полной рубрики миссия не видна как готовая в каталоге.
- Добавить транзакционную повторяемую publication команду с --dry-run, проверкой
  baseline/PK/private rules/relationships. На refusal не оставлять частичные записи.
- Сохранить Attempt/Completion/idempotency и старые PK/версии/прогресс. Новые
  Completion создаются только сервером после validation и prereq unlock.
- Проверить цепь 01→02→03→04→05→06→07, locked deep links, reload/повторное открытие,
  stale versions, потерянный ответ и uncertain retry исходного body/key, 409/429.
- Published_total HTML после публикации — 7; absent missions других миров не
  имитируются готовыми. C-02 рёбра будущих JS/Python не требуют их реализации здесь.

## 5. Quality gate

1. Frontend unit/integration и Django suite с новыми positive/negative и security
   cases; production build; system checks/migration drift; hash locks и audits.
2. Сохранить baseline gate шести миссий и добавить отдельный full-HTML сценарий
   с 10 runtime-миссиями. Старые tests не объявлять доказательством новых контекстов.
3. Live API: последовательность, permissions/CSRF/Origin, concurrency/idempotency,
   fail-closed/rate limits, retention/source privacy и synthetic backup/restore.
4. Browser matrix: доступные Chromium/Firefox/Edge, desktop/mobile, обе темы,
   keyboard/accessible names/alt, reduced motion, network/iframe isolation.
5. Независимые наборы используют owned disposable DB/process windows; реальные
   production limits/CSP/CSRF не меняются ради прохождения тестов.
6. Человек проверяет **новые** HTML-04–07 на PC и физическом Android, в том числе
   img/alt/ссылки и длинный документ с клавиатурой. Прежний Android PASS шести
   миссий этого не доказывает. При отсутствии человека — явный NOT RUN/BLOCKED.

Каждый результат — PASS, FAIL, BLOCKED или NOT RUN с точным SHA/средой.
Полный a11y/absolute beginner review, production TLS/ACL/scheduler/backups остаются
отдельными release gates, если фактически не проверены. Не объявлять их закрытыми.

## 6. Поставка

Небольшие осмысленные commits, без force push/squash/rewrite/delete чужих веток.
Обновить readiness matrix, TASK/README и создать
`docs/final-sprint/10-html-island-implementation.md`: исходный/итоговый SHA,
принятые payload/rubrics, исправления, automated/human результаты, блокеры,
реальный runtime count и следующий конкретный этап CSS Kingdom.

Отправить feature/final-sprint-03, открыть Draft PR в dev. Hosted CI проверить
на точном итоговом HEAD; не выдавать старый green run за текущий.
Merge, deployment и release только по отдельному разрешению COUnT.
После отчёта остановиться. Семь HTML-миссий не означают готовность всего 29/29.

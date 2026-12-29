# FINAL-04B — CSS Kingdom 7/7: реализация и техническая приёмка

## Результат и авторизация

COUnT явно утвердил весь FINAL-04A на
`16aa445ab9a77ef45a5287547cbca6212875637d`: шесть точных v1 рубрик, конечные
домены, AST/IR, fixed-template/static-hash preview, threat model и план.
Разрешена полная реализация в существующей `feature/final-sprint-04` / PR #44,
без повторного согласования отдельных миссий. Merge dev/main, release,
deployment и FINAL-05 не разрешены и не выполняются.

**Реализованы CSS-02–07/v1. CSS Kingdom 7/7, HTML Island 7/7; после явной
публикации каталог 16/29.** Оставшиеся 13 миссий/аккаунты/claim/награды/новые
JS/Python runners не входят в поставку. CSS-01/v1, его payload, validator,
старый preview, content_version и существующий прогресс сохранены.

**Ручные PC и physical Android: NOT RUN (owner-deferred), не PASS.** Повторно
не запрашивались. Headless/viewport/keyboard-height simulation не меняют статус.

## Что реализовано

- `css_check.py`: bounded preflight → tinycss2 AST → canonical finite IR,
  затем server target comparison. Полные exact scopes 02–06 и base/media07,
  aliases03, numbers/units/case/HEX/repeat/explicit tracks, duplicate/unknown
  tokens/rules/attrs и recovery отказ. Ни browser CSS execution в Django,
  ни regex stylesheet parser, ни доверия к клиентской геометрии.
- Независимый CSS Tree adapter `cssIR.js`; та же IR `{base, media}` для полной
  безопасной формы либо null. В IR нет raw source, callback, URL или Completion.
  Неправильный starter может иметь safe IR и показывать неверный результат;
  целевые значения проверяются только сервером.
- Explicit `(css-02…07,1)` / `css_structure` registrations и frontend
  capabilities; прежние API/version/unlock/CSRF/Origin/idempotency/rates unchanged.
  Параллельные зависимости 04/05 сохранены; 07 требует 04+05+06.
- `publish_css_kingdom --dry-run` и атомарная публикация шести missions/chapters.
  Проверяются exact CSS01 baseline/rules/relationships/lesson. Drift не затирается;
  missing last validator/dry-run/error откатывают весь пакет. Повторные seed,
  Wave31/HTML/intro/CSS команды не обрезают полный CSS lesson и не заменяют PK.
- `sync_css_manifest.mjs`: deterministic extraction ограниченных frontend данных
  и static stylesheet hashes. Reference/target/test corpus не попадают в bundle;
  это уменьшение payload, а не секретность.
- `CssPreview`: фиксированный HTML, только enum attrs платформенного wrapper,
  один неизменный stylesheet с native SHA-256 check и hash-only CSP. Пустой
  sandbox, no-referrer, никаких learner CSS/HTML/URL в DOM/CSSOM, styles attrs,
  insertRule или глобальных стилях. Старый HTML preview CSP/style-src none
  byte-for-byte сохранён, raw source всегда остаётся данными.
- Реальные game scene тексты из утверждённого JSON; успех/continuation только
  от сервера. Read-only HTML/доступные значения, последовательные hints, actual
  iframe width, presets240/320/768, Light/Dark/reduced motion и scoped layout.
  Никаких XP/achievements/leaderboard/наград.

## Публичность рубрик и предел контроля

`private_criteria`, reference и исходные тестовые спецификации находятся в
публичном репозитории. **Они не секретны.** Исключение из Challenge API и app
bundle — contract/payload minimization; оно не обеспечивает confidentiality или
anti-cheat. Ученик может прочитать/скопировать reference и отправить корректный
CSS. Сервер защищает ownership/version/unlock/Completion и безопасность входа,
но не доказывает самостоятельность или понимание учебного материала.

## Автоматические результаты

| Проверка | Результат |
| --- | --- |
| Full Django suite | 106/106 PASS |
| Frontend tests | 74/74 PASS |
| Production build | PASS; narrow parser/walker imports, main JS ≈446kB / gzip136kB; без предупреждения >500kB |
| Canonical IR golden corpus | 768/768 в обеих реализациях; 36 approved positives, 60 approved negatives, все105 finite states и adversarial/boundary vectors |
| Actual server/client differential | 768 golden +1800 deterministic mutations =2568 exact IR comparisons PASS |
| Fixed compiler unit checks | Все105 complete IR ×2 themes; native hash/unknown enum/version/extra property/failure checks PASS |
| Django check / migration drift | PASS / No changes detected |
| Production settings / disposable legacy upgrade harness | PASS; HSTS includeSubDomains/preload domain review по-прежнему отдельно |
| npm audit / pip check / Python PyPI+OSV audit | 0 known vulnerabilities / PASS / no known advisories reported в текущем snapshot |
| Full live security/API/browser gate | Exit code и per-engine Chrome/Firefox/Edge результаты на delivery SHA — в PR #44/final handoff; локальный лог `.wave30-qa/final04b/gate-complete.log`, browser JSON и screenshots рядом |
| Hosted CI exact final HEAD | Exact SHA/run URL/status — в [PR #44 checks](https://github.com/artushbagratunyan/easy-learn/pull/44/checks) и final handoff после push; локальный PASS не означает hosted PASS |
| Manual PC/physical Android | NOT RUN (owner-deferred) |

После narrow imports frontend targeted suite повторён 5/5, actual IR parity
повторён без расхождений. Publication suite повторён 7/7 после добавления проверки
всех прежних Challenge rows. Эти повторы проверяют изменения, не новые human PASS.
Полный frontend suite/build затем повторён: 74/74, main JS445.81kB/gzip136.22kB.
Runtime implementation commit — `bddaed7`, screenshot harness correction — `aa5ef27`;
последующий documentation commit
содержит этот отчёт. Exact delivery SHA и hosted run URL/status фиксируются в
существующем [PR #44](https://github.com/artushbagratunyan/easy-learn/pull/44)
и final handoff после push, без само-ссылочного SHA внутри коммита.

Дифференциальные тесты выявили и закрыли различия: tinycss2 legacy CDC skip и
пустые declarations, представляемые CSS Tree как Raw. Строгий профиль теперь
отвергает CDC и Raw/empty-declaration recovery согласованно, без изменения
принятых positive допусков/target-значений. До AST ограничены размер, comments,
depth, tokens и numeric representation, включая огромные числа/exponents/signs.
Все исходные 96 примеров сохраняют утверждённый результат/feedback criterion.

Прямая JSON-сверка с APPROVED HEAD16aa445 подтвердила неизменность mission,
grammar, private_criteria, reference_solution и preview всех шести контрактов.
Менялись только approval/runtime metadata и явное пояснение публичности эталонов.
Diff CSS01 validator/payload/IntroPreview и прежнего HtmlPreview пустой.

## Gate и реальная публикация

```powershell
.\.venv\Scripts\python.exe tools/run_security_gate.py --final-sprint --pilot --html-island --css-kingdom
```

Порядок: прежние 3/6/7/10-mission stages → corpus/manifest/parity checks → CSS
dry-run → реальная публикация в owned disposable SQLite → повтор всех старых
команд → новый actual API/UI16 phase. Никакой fixture fallback не считается
серверным успехом. Новые tests snapshot старые Attempt/Completion/replay и
проверяют nullable/provenance через продолжающиеся старые retention/restore suites.

Новая стадия проверяет all768 inputs через UI preview, all105 safe states ×2
themes с measured computed styles/layout, broad Grid variants, actual media
320/390/600/601/768/1024; все starters/hints и server success/reload. Lost response
retry повторяет исходные body/key; stale409, replay200, CSS7/7 и catalog16/29.
Parent/cookie/storage/popup isolation, effective inherited CSP, unhashed style
block, zero external requests и отсутствие synthetic source sentinel в DB/logs.
Скриншоты/actual results: ignored `.wave30-qa/final04b`.

Особенности automated input в Firefox учтены явно: insertText отбрасывает NUL,
поэтому только при несовпадении DOMString стенд использует native textarea setter
и bubbling input, затем проверяет точное равенство golden source. Число таких
случаев записывается в browser JSON; parser и ожидаемый IR не ослабляются.
Заблокированный sandbox popup в Firefox может бросить InvalidAccessError,
в Chromium — вернуть null/бросить SecurityError; стенд проверяет эти конкретные
результаты и отсутствие новой страницы. Перед screenshots iframe вводится в
видимую область и повторно проверяется computed geometry, чтобы full-page capture
не оставлял off-screen opaque iframe неперерисованным.

Два независимых logical learning batches разделяют rate window **только owned
temporary DB**. Сессия, Attempt и Completion остаются; production limiter и
settings не меняются. Между browser suites перезапускается только принадлежащий
runner backend (как прежде), без убийства сторонних процессов.

## Dependencies, лицензии и operational ограничения

Добавлены только tinycss2 **1.5.1** (BSD-3-Clause; universal wheel SHA-256 в lock)
и CSS Tree **3.2.1** (MIT), mdn-data **2.27.1** (CC0). source-map-js **1.2.4** уже
был в lock, теперь также runtime dependency CSS Tree. Остальные версии/hashes
не обновлялись. License notices сохранены в public/licenses; tinycss2 LICENSE
остаётся в installed wheel. Полный lexer/MDN grammar не нужен в app: используются
отдельные parser/walker exports с тем же AST; лицензии транзитивных пакетов сохранены.

Native Web Crypto вызывается в parent, не в opaque iframe. Для style-integrity
нужен **HTTPS или localhost**. На plain LAN HTTP без Web Crypto — явный
placeholder; unsafe-inline, custom hash, новый origin или слабый sandbox fallback
не добавлены. Server grading от наличия preview не зависит. Production parent
CSP должен разрешать reviewed fixed stylesheet hashes; child HTML style-src none
не ослабляется. Если hash/parent policy не разрешают styles — BLOCKED, не PASS.

Новый optional `run_pilot.py --css-kingdom` выбирает новую
`.wave30-qa/final04b/human` и все16 версий. Старые FINAL02/HTML04/HTML7 human DB,
ключи, Completion и личная база не заменялись/не reseed. Пилот не запущен для
ручной приёмки: владелец её отложил. Новых сетевых/Firewall/profile правок нет.

## Оставшиеся gates

Независимое review, full accessibility/pedagogy, физические устройства,
production TLS/CSP/ACL/scheduler/retention/backups/restore/load evidence остаются
отдельными review/release задачами. Self-review/автоматика не закрывают их.
PR #44 остаётся для финальной приёмки COUnT. Следующий FINAL-05 не начинается;
merge/release/deployment требуют отдельного разрешения.

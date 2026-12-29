# FINAL-06-PRE — независимое инженерное ревью FINAL-05

29.12.2026. Новое scoped code/evidence review, не повтор заявления05B,
не pentest и не физическая приёмка. [Текущие проверки/сдача](24-final-06-checkpoint.md).

## Проверенная исходная точка

GitHub connector: получены metadata и полные file patches PR44/45/46;
выбранные реализации проверены в соответствующем локальном дереве.
Все три PR OPEN/Draft; цепочка:

| PR | Head SHA | Head → base | Files |
| --- | --- | --- | --- |
| [44](https://github.com/artushbagratunyan/easy-learn/pull/44) | `2c32a707583d71b8571017667ea7323f56681195` | feature/final-sprint-04 → dev | 50 |
| [45](https://github.com/artushbagratunyan/easy-learn/pull/45) | `7a769fd29aade29f528a90c93f482d32424a2eb1` | feature/independent-remediation → feature/final-sprint-04 | 12 |
| [46](https://github.com/artushbagratunyan/easy-learn/pull/46) | `1f1236d23a7b2aa83aefd02a327884f8b58b21db` | feature/final-sprint-05 → feature/independent-remediation | 60 |

Checkout `Documents/ChatGPT/easy-learn/final-sprint` был чистым на exact HEAD46.
`feature/final-sprint-06` создана от него по прямому заданию владельца;
это разрешённое исключение из общего AGENTS «ветка от dev».
Main/dev и исходные ветки44–46 не изменяются. Не использовать соседний reel
как приложение или исторический Desktop checkout вместо проверенной копии.

Прочитаны AGENTS/TASK/README/ARCHITECTURE/SECURITY, C-01/C-02/контракты06,
итоговые отчёты/контракты/reviews16–20, security05A/05B и04, контекст прежних
HTML/CSS/guest gates и выбранные security operations/review документы.
Проверены js_bounded/js_check/js_content, jsModel/JsPreview/MissionPage,
registry/validators/publication/publishers, progress/submissions/version/CSRF,
test_js_city/frontend tests, corpus/boundaries/parity/native/benchmark,
browser/security runner/CI и предыдущие tracked evidence. Ревью относится
к этим границам, не ко всем возможным будущим атакам или инфраструктуре.

## Подтверждённые находки и решения

| ID | Приоритет | Доказательство и действие |
| --- | --- | --- |
| R06-01 | Medium, CI coverage | ci.yml pull_request branches перечисляет dev/main/04/independent-remediation, но не новую требуемую base feature/final-sprint-05. Такой Draft PR не запустит Foundation CI. Добавлена ровно эта base; push filters/permissions/actions/secrets unchanged. Проверить фактический запуск final SHA, не только YAML. |
| R06-02 | Low, документный статус | TASK/README/матрица начинались с05B и запрета начала06. Новое задание разрешило06-PRE/A, но не06B. Добавлены current-status links/табличные proposal отметки, исторические отчёты сохранены. Runtime22/29, не28/29. |
| R06-03 | Уточнение evidence | Hosted success3/3 не означает Firefox/Edge PASS: job logs содержат BLOCKED для отсутствующих engines. Отчёт05B это различает; подтверждён hosted Chrome159.0.8154.6, локальный previous all-engine evidence — отдельный self-reported artifact. Нельзя объявлять прошлые локальные159 прогоны новым текущим PASS. |
| R06-04 | Обязательный checkpoint | Нужен новый Python runtime; прежний01 — одна AST-команда print. Разработаны22/P-A/spec23; до явного approval никаких новых Python runtime/validators/publisher/capabilities/graph changes. |

Новых доказанных Critical/High в просмотренном J-A runtime не найдено.
Это ограниченный результат code+fixture review, не гарантия безопасности.
Не добавлялся глобальный рефакторинг или искусственные runtime fixes без
воспроизводимого дефекта. Изменения legacy rubrics/версий не требовались.

## J-A: parser и ресурсы

Server esprima2, client Acorn независимы. Preflight ограничивает UTF-8 source,
tokens/comments/delimiters/number/string до parser. Для strings/comments
есть состояния, nested assignment/unary/member chains ранне отклоняются.
Parse recovery не используется. После parser полный обход **всех** nodes,
включая dead branches: allowlist/512nodes/depth12/32statements/16bindings/
4functions/2params. Identifier/member/call dispatch не даёт host object,
constructor/prototype/dunder/import/network API. AST errors sanitised.

4096 per-run и65536 scenario fuel учитывают AST/node/string/list operations;
array32/string128/integer magnitude1e6/output2048/stdout16/events16/listener1/
depth4 guards. Acyclic graph включает filter callbacks и event handler calls.
Join проверяет projected bytes/scalars до allocation. Output включает globals
и имена, не только stdout. Snapshot копирует массивы и не содержит source/AST.
Server deadline50ms и full validator500ms — synchronous acceptance guards,
не OS preemption стороннего parser. Это ограничение05B правильно раскрывает.

Ручные direct calls Machine в тестах получают только trusted fixtures;
production inputs идут через source/typed branches и прежний bounded API.
Unit fuel/depth counters дополняют, а не подменяют full-path40boundary fixtures.
Повторно проверено1040 exact parity и старые2568 CSS cases.

## J-A: семантика и scope

Let/const cells сохраняют initialization/TDZ; const binding нельзя переназначить,
его array elements mutable. Block scope и function frame изолированы;
callee видит свои locals и globals, не locals caller. Static resolver проверяет
включая dead code, запрещает ambiguities/shadowing, ацикличный graph/depth4.
Набор языка намеренно уже общего JS: только typed scalar operations, bool
conditions, dense string arrays и allowlisted methods; coercion/loops/objects/
arrows/ASI не поддержаны. Это сообщается как профиль, не invalid JS.
UTF-16 string order на сервере реализован явно; equality/indexOf/filter/includes/
join на допустимых scalar inputs согласованы.31 trusted references/alternatives,
96 fresh Node-process scenarios повторно прошли, negative/fuzz не исполнялись.
Оракул проверяет положительный профиль, не всю JS спецификацию.

## Virtual controls, сервер и прогресс

document.querySelector распознаётся моделью и возвращает только opaque Control
для query/list/count. textContent → typed text; addEventListener → handler ID.
Настоящий handler принадлежит React, learner function не JS callback.
Source/outputs только escaped text, нет learner HTML/styles/URL или мостов.
Старые HTML/CSS sandbox/CSP не расширены. JsPreview запускается явно,
input bounded,16events; source edit сбрасывает active model. MissionWorkspace
имеет key mission.id:content_version, поэтому новый mission/version размонтирует
прежний preview; просмотр этого key не дал основания объявлять ложный stale bug.

Server grade независимо строит AST, проверяет input baseline/операции/fixtures,
а не browser passed. Attempt принимает только code/content_version; guest cookie,
CSRF/Origin/rate/ownership/unlock/versions/idempotency/atomic writes сохранены.
Код не сохраняется: только digest/fingerprint/fixed feedback/provenance.
Publish JavaScript City защищает точный01/lesson baseline/relations, использует
transaction.atomic и dry-run, drift rollback. Tests покрывают повтор всех прежних
publishers, неизменность старых PK/версий/Completion/Attempt/replay.
Python graph05←02 ещё не применён — правильно для прежней05B фазы.

## Проверка достоверности заявленных результатов05B

GitHub [run52514484881](https://github.com/artushbagratunyan/easy-learn/actions/runs/52514484881)
привязан к **exact1f1236d**: SUCCESS3/3. Прочитаны actual step summaries и
полные job logs162468134569/162468134655/162468134250:

- Frontend:83tests/83pass,build,audit0known.
- Backend:117tests/OK,checks/drift/pip/audit/upgrade/production; benchmark max
  attempt11.014ms в hosted run, а не старое локальное12.497ms.
- Browser: Chromium159.0.8154.6,full legacy+HTML/CSS/JS phase,2568CSS и1040JS
  parity,31/96 native semantic checks;Firefox/Edge BLOCKED в hosted image.

Существующие tracked final05b-results.json содержат предыдущие локальные
Chrome/Firefox/Edge159 reports и точные counts. Они согласованы с описанием
PR46, но не являются новым независимым запуском в этой среде. Нынешние локальные
результаты и средовые отказы перечислены в24, не переписаны поверх истории05B.
Физическая PC/Android QA,a11y/pedagogy и production infrastructure evidence
по-прежнему NOT RUN/отдельные gates. Цель28/29 ещё не достигнута.

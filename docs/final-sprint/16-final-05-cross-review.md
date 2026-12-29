# FINAL-05 PRE — независимое перекрёстное ревью

29.12.2026. Это новое scoped review кода, а не повтор self-review, pentest,
ручная приёмка или разрешение выпуска. Результаты запуска — [report 18](18-final-05-delivery.md).

## Проверенная цепочка и scope

Live GitHub REST `/pulls/44` и `/pulls/45` подтвердил перед изменениями:

| PR | Состояние | Head | Base |
| --- | --- | --- | --- |
| [44](https://github.com/artushbagratunyan/easy-learn/pull/44) | OPEN, Draft | `2c32a707583d71b8571017667ea7323f56681195`, feature/final-sprint-04 | dev, `746c18e5c44f2e9c4b538829d09cda8033c6c0bb` |
| [45](https://github.com/artushbagratunyan/easy-learn/pull/45) | OPEN, Draft | `7a769fd29aade29f528a90c93f482d32424a2eb1`, feature/independent-remediation | feature/final-sprint-04, head PR44 |

Рабочая копия `Documents/ChatGPT/easy-learn/final-sprint` была чистой на HEAD45.
Новая `feature/final-sprint-05` создана ровно от этого SHA, по прямому заданию
владельца (исключение из общего AGENTS «от dev»). База нового Draft PR —
`feature/independent-remediation`: diff содержит только работу FINAL-05.
Исходные ветки, main/dev, пользовательские БД и данные не изменяются.

Прочитаны AGENTS, TASK, README, ARCHITECTURE, SECURITY; документы final-sprint
01–15 и security reviews/threat models; контракт FINAL-02/C-01/C-02;
код css_check/css_content/publish_css_kingdom, registry/validators/publication,
CSS IR/preview/capabilities, гостевой progress и новые тексты PR45;
CSS corpus/tests/browser harness, действующий CI и security runner.

## Находки

| ID / приоритет | Доказательство | Решение |
| --- | --- | --- |
| R05-01 / Medium, диагностика | `cssSyntaxStatus('.island-card { width: 200px;')` и незакрытый комментарий давали unknown: общий catch preflight скрывал конкретную синтаксическую проблему. Пользователь видел «не поддерживается», хотя ему надо закончить правило. | Различать SyntaxError только для незакрытого комментария/несбалансированных delimiters. Depth/token/comment/byte/profile limits остаются unknown; parser не вызывается после отказа preflight. Regression test, все 768 IR и 2568 parity cases неизменны. |
| R05-02 / Medium, отсутствие автоматической проверки stacked PR | `ci.yml` принимал pull_request только на dev/main. PR45 на feature/final-sprint-04 и новый PR на independent-remediation не получали Foundation CI. | Добавлены ровно две разрешённые integration bases к pull_request filter. Push filter, read-only permissions, pinned actions, отсутствие secrets и privileged triggers сохранены. |
| R05-03 / Low, история документов | Roadmap начинался с 04A/10 runtime; TASK запрещал FINAL-05 в историческом блоке, хотя новое задание уже разрешило его. | Новые current-status блоки и ссылки; старые записи сохраняются как история. Runtime не подменён целью 22/29. |
| R05-04 / архитектурная контрольная точка | Утверждённая строка JS06 требует отдельный preview origin; нынешний JS01 — literal-only. Ни bounded JS interpreter, ни виртуальный DOM/events ещё не утверждены. | Полные контракты и модель угроз представлены владельцу. Не регистрировать/публиковать JS02–07 до решения. Это blocker реализации, не дефект старого JS01. |

## Оценка PR44

Серверный preflight ограничивает UTF-8 32768, комментарии 2048 bytes, tokens
2048, depth 4, numeric representation 8 chars до tinycss2. Общий HTTP body limit
остаётся 65536. Nested AST обход ограничен глубиной preflight; деклараций ≤16,
правил ≤2. Нет eval, исполнения CSS, сети или browser grading в Django.
Allowlist AST и конечные домены не допускают URL, escapes, arbitrary selectors,
custom properties, important, duplicate aliases или неизвестные media shapes.

Клиентский parser независим от tinycss2, применяет те же ограничения, возвращает
только finite IR/null. Builder повторно проверяет форму IR, пары ID/version,
ключи и enum slots; выводит фиксированные HTML/styles. Raw CSS не попадает
в stylesheet, атрибуты стиля или доверенный DOM. SHA проверяется штатным Web
Crypto; отказ не включает fallback. iframe sandbox пустой, scripts/network/URLs
отсутствуют, child CSP hash-only; прежние HTML/CSS01 paths не расширены.

Публикация в transaction.atomic, dry-run rollback, exact baseline guards,
проверка registry перед is_published и повтор старых publishers обоснованы:
это защита drift/ownership, не неоправданное дублирование архитектуры.
css_content/manifest копируют только утверждённые presentation fields; consistency
tool проверяет синхронизацию. Общий server-owned Attempt/Completion handler
не переписан. Старые PK/versions/completions/replays snapshot-проверяются тестами.
Обнаруженных новых Critical/High в просмотренных границах нет; это ограниченный
вывод review, не доказательство отсутствия всех уязвимостей.

## Оценка PR45 (Terra)

Три коммита меняют 12 файлов; серверных rubric/версий/прогресса не меняют.
Сообщение о 30 днях inactivity/90 днях absolute guest lifetime соответствует
существующей политике; cookie — доступ к серверной сессии, перенос не обещается.
CSS diagnostic отделён от grading и render gate: parsed не означает permitted,
unknown не означает invalid. Проблема конкретных EOF/delimiter сообщений
исправлена R05-01. Повторный diagnostic parse делается только для IR-null,
после того же preflight, не создаёт неограниченный parser path.
Тексты production readiness и learning review обозначены как планы/наблюдения,
не выданы за deployment/исследование новичков. Дублировать guest session engine
или новый renderer для исправлений не требуется.

## Остаточные ограничения

CSS parser проверяет поддерживаемую запись, а не полную семантическую валидность
всего CSS. Unknown для строк/escapes/лимитов намеренно консервативен. Конечная
схема не обещает arbitrary CSS playground. Synchronous parsing bounded, но
UX latency на слабом физическом телефоне ещё не измерена. Production parent CSP
должен разрешить фиксированные hashes; инфраструктура/ACL/TLS/backup/scheduler,
полный a11y и independent pedagogy остаются открыты. Ручная приёмка не выполнена.

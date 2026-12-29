# FINAL-05B — scoped implementation/security review

Авторизация: COUnT явно утвердил J-A, пакет17 и threat model на HEAD30b96be.
Это инженерный self-review и автоматические проверки, не независимый pentest,
физическая приёмка или разрешение production. [Report20](../final-sprint/20-javascript-city-implementation.md).

## Действительная граница

esprima2 server / Acorn client используются только как независимые parsers.
До них один линейный lexical pass ограничивает8KiB/1024tokens/depth12/comments1KiB,
числа6digits/строки128scalars; учитывает strings/comments/escapes, а не считает
скобки регуляркой. Valid unsupported tokens/keywords/chains/ASI отделены от
definite malformed syntax. Цепочки вложенных assignments/member/unary, которые
не входят в профиль, отсекаются до general parser; нет parser recovery.

После AST: полный обход всех ветвей, включая недостижимые; exact node types,
≤512nodes/depth12/32statements/16bindings (включая function names/parameters),
≤4functions/2parameters; JS05 отдельный максимум2functions. Unknown identifiers,
shadowing, function values, host members/constructors и замыкания вне известных
top-level lexical bindings отвергаются. Call graph учитывает filter callbacks
и не допускает recursion/mutual recursion. Member read имеет только typed
dispatch; property строки не попадают в getattr/host object indexing/callback.

Сервер исполняет **операции над данными AST**, не JS/Python source: нет eval,
exec, Function, Node subprocess, VM, browser runtime, dynamic import или DB-selected
callable. Known-function invocation — таблица AST по имени; возвращаются только
scalars/dense string arrays/opaque Control IDs. Controls не являются DOM nodes.
На клиенте реальный React handler принадлежит приложению, learner callbacks
никогда не становятся JavaScript-функциями. Нет iframe script/message bridge,
нового origin, learner HTML/CSS/URL sinks или capabilities сети/storage/API.

## Семантика и ресурсы

Поддерживаемые конструкции сохраняют стандартную JS-семантику: let/const и TDZ,
lexical scopes (не dynamic scoping), top-level function declarations, array index/
mutation/length, strict equality, integer arithmetic, UTF-16 string comparisons,
indexOf первого совпадения/-1, filter в исходном порядке, includes и join.
Unsupported coercion/loops/objects/ASI/arrow/module/async — отдельный feedback,
не утверждение о неверном синтаксисе JavaScript.

Каждый run/vector получает новую environment; function frame видит только свои
параметры/locals и globals текущего run. Состояние events не переносится между
запусками. Steps4096/run и65536/scenario, calls4, events16, listener1, array32,
integer abs≤1e6, stdout16, output/global IR text≤2048 UTF-8bytes. Join проверяет
projected size до allocation и string result≤128; global IR quota учитывает
также массивы/скаляры и имена переменных, а не только консоль. Snapshots содержат только typed data.
Полный diagnostic trace создаётся тестами; production UI показывает один текущий
snapshot и не пересылает trace как proof.

Server fuel проверяет elapsed50ms/fixture fail-closed; общий validator deadline500ms.
Это synchronous guard в точках выполнения, **не OS-level preemption** стороннего
parser или гарантия CPU/memory изоляции произвольного JS. Защита parser — строгий
предварительный source/token/shape bound и обработка RecursionError/MemoryError.
Профилирование и N/N+1 отдельно перечислены в report20; thresholds не увеличивались.

## Preview и прогресс

Explicit Run: parser не запускается на каждый keystroke. Result snapshot связан
со своим source; старое состояние не может считаться результатом нового кода.
Input≤128, event17 блокирует модель до нового Run. Fixed controls/escaped text,
native keyboard/input, focus retention и honest limit messages. Старый HTML/CSS
sandbox/CSP byte-for-byte не расширен; JS01 validator/version/Completion прежние.

Source/version идут через существующий Attempt API. Клиент не присылает
IR/passed/outputs/events как proof; unknown fields400. Server registry выбирает
trusted callable; CSRF/Origin/owner/version/replay/rates/provenance сохраняются.
JS06 требует HTML05; graph updates относятся только к новым JS05/06. Python
registry/content не менялись. Publisher transaction/dry-run/repeat/drift guards
проверяются на synthetic DB; старые PK/version/Completion/Attempt/replay сохраняются.

## Supply chain и review findings

Acorn8.19.2/MIT ([upstream](https://github.com/acornjs/acorn), [npm](https://www.npmjs.com/package/acorn))
и esprima2 6.0.0/BSD-2-Clause ([PyPI](https://pypi.org/project/esprima2/6.0.0/),
[upstream](https://github.com/s0md3v/esprima2)) закреплены exact. Wheel universal
SHA2560596fae544e0a9d7a07b1243ee9e9016b568812c20f9a06cb8f85bbb7c2ef443,
npm integrity в lock; licenses сохранены. Нет массового upgrade, browser CDN
или runtime downloads. Audits — snapshot известных advisories, не полная
гарантия supply-chain. Native semantic oracle — **только** reviewed positive
fixtures в отдельных disposable Node processes; не читает submissions/DB и не
запускает negative/fuzz cases. Production не импортирует этот инструмент.

Исправлены по фактическим проверкам: stale snapshot/source binding, ambiguous
browser selector, единый early отказ длинным unary/member/assignment chains,
output quota с учётом global IR и стандартное UTF-16 сравнение. None of these
changes broadens learner capabilities or changes old mission rubrics.

## Открытые пределы

Независимое external security/a11y/pedagogy review, physical devices и production
TLS/ACL/retention/backups/load/shared limiter не закрыты автоматикой. Полная
native DOM execution не поддерживается и не подразумевается завершением J-A.
Выводы review ограничены кодом/fixture matrix, а не заявлением об отсутствии
всех будущих уязвимостей. Merge/deployment/Release не выполняются.

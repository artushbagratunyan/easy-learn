# FINAL-05A — JavaScript: проект границы доверия

**APPROVED COUnT на HEAD `30b96be39b93a042de932a120199dc346fdaca87`, 29.12.2026.**
Checkpoint J-A закрыт прямым сообщением владельца, реализация05-B разрешена.
Исторические формулировки предложения ниже сохраняют происхождение решения;
J-B не выбран. [Implementation review](final-05-javascript-implementation-review.md)
и [актуальный отчёт](../final-sprint/20-javascript-city-implementation.md) отделяют
проектные требования от выполненных проверок.
29.12.2026. Точный язык/миссии/рубрики — [контракт 17](../final-sprint/17-javascript-city-contract.md).
Предложение J-A не ослабляет CSP/sandbox, но вводит новый доверенный parser/
interpreter и виртуальную модель DOM/events. Именно это активирует контрольную
точку задания. Существующий JS01 literal validator сохраняется отдельно.

## Активы и поток данных J-A

Защищаются parent DOM/session/cookies/storage/CSRF/API, server availability,
guest ownership, progress versions/replay, приватность исходника и доступность
учебного интерфейса. Ученик контролирует source, input text и HTTP requests;
клиент/preview/AST/output/passed не доверенные доказательства. Repository
maintainer/dependency compromise — отдельная supply-chain граница.

Source → UTF-8/lexical limits → strict parser → mission AST allowlist → typed
bounded evaluator → finite scalar/array/event IR → fixed platform presentation.
Сервер самостоятельно повторяет этот pipeline на исходнике и trusted fixtures,
создаёт Attempt/Completion прежним transaction handler. В Django допустима только
интерпретация ограниченных **данных AST** штатными проверенными операциями;
никакой трансляции в Python/JS, exec/eval/subprocess JS runtime или пользовательских
callables. Каждый AST node обрабатывает заранее известная ветвь dispatcher.
Свойства языка реализуются вручную на типизированных значениях, без getattr,
dynamic import, Python object exposure или обращения к свойствам JS host objects.

Client выполняет независимое преобразование **данных**, а не learner JS.
JS06/07: query/list/count — opaque capability IDs в модельном состоянии,
не DOM nodes и не реальные document references. document.querySelector —
распознаваемый AST шаблон ровно для известных literal selectors; interpreter
не вызывает browser document.querySelector по строке ученика. textContent
assignment формирует typed text-output record, а не пишет в DOM.
addEventListener формирует record {control: query, event: input, handler: knownId};
реальный React handler принадлежит платформе и вызывает только reviewed reducer
на проверенном IR. Learner function не становится JS callback. На input
пересчитывается модель из нового состояния в пределах бюджета. Start/Run/reload
создают новое состояние; старая подписка/замыкание не переносится.

Parent React показывает лишь escaped text и фиксированные input/output controls.
Не использовать dangerouslySetInnerHTML, innerHTML, cssText, new Function,
eval, script insertion, inline handlers, dynamic module imports или learner
URLs. HTML/CSS preview остаются с прежним пустым sandbox/CSP. J-A не добавляет
iframe scripts, message bridge, worker, новый origin, сеть или storage access.
Доступ trusted UI к API для штатной отправки source остаётся прежним; у учебной
модели таких capabilities нет. Иллюстрация не обещает нативный DOM playground.

## Конкретные лимиты, до первого parser/runtime commit

| Ресурс | Лимит и отказ |
| --- | --- |
| HTTP | Прежние32KiB source/64KiB body и native rate/CSRF/Origin/version/owner guards. Source >32KiB — прежний413. |
| Учебный source | ≤8192 UTF-8 bytes, ≤1024 tokens, lexical depth≤12, comments≤1024bytes. До AST; reject raw invalid Unicode/control/unknown lexeme. Меньший профильный лимит — fixed feedback, не parser fallback. |
| AST | ≤512 nodes, node depth≤12, ≤16 bindings, ≤4 top-level functions, ≤2 parameters, ≤32 statements. AST types/keys exact, без recovery. Preflight scanner обязан учитывать strings/comments; blind bracket count недостаточен. |
| Значения | Только scalars и dense string arrays≤32; string≤128 Unicode scalars, integer abs≤1000000. No object/prototype/native handles. Copy-on-input, typed immutable outputs; mutation только разрешённых bindings/indexes. |
| Вычисление | ≤4096 node/primitive steps на весь test/run, включая AST checks, comparisons и элементы filter/indexOf/join; вызовы≤4 depth, recursion/cycles statically reject. Каждая string operation тарифицируется также по просмотренным символам, join — по результату. До allocation проверять projected size. |
| Events | ≤1 input listener, ≤1 event handler arity0; filter callback arity1; ≤16 events в server scenario, общий budget≤65536 steps; no events dispatch/timer scheduling со стороны learner. |
| Результат | ≤16 stdout entries, ≤2048 UTF-8 bytes всего output/IR text, ≤32 model rows. Ошибки fixed criterion/message, без AST/source echo/stack trace. |
| Время | Сервер budget и профилирование с целью≤50ms/fixture,≤500ms/attempt на задокументированном CI CPU; превышение — fail closed и blocker публикации. Это acceptance target, не обещание hard OS deadline для synchronous interpreter. |
| Состояние | Новая environment/arrays/logs/listeners на каждый run/vector. Никакого persistence source, parser AST или learner state в shared cache/localStorage; только прежние hash/provenance records. |

Без доказанного linear/bounded parser до allocation и всех лимитов J-A не
публикуется. Operational proxy limits остаются отдельной инфраструктурной задачей.
Если measured budgets недостаточны, не увеличивать лимиты молча: owner review.
Штатный parser cancellation по wall clock нельзя выдавать за гарантированное
ограничение памяти/CPU: главная защита — source/token/node/value/operation bounds.

## Threat cases и обязательные будущие проверки

| Угроза | Защита / ожидаемый результат |
| --- | --- |
| Trusted DOM XSS/HTML injection | Source/query/outputs только escaped text; '<img onerror=...>' не создаёт node. Ни один AST record не выбирает компонент/attribute/URL. |
| Escape через constructor/prototype/computed member | Exact member allowlist; запрет __proto__/prototype/constructor, globalThis/this/window/parent, native object/function references. AST key shape и typed dispatch, не blacklist в произвольном JS. |
| Network/cookie/storage/API exfiltration | У model отсутствуют capabilities fetch/XHR/import/WebSocket/navigator/location/document.cookie/storage, и URL output sinks. Request instrumentation: ноль запросов из learner pipeline. |
| CPU/memory DoS | Bounds до parser, ацикличный call graph, no loops, per-node/char fuel, bounded arrays/strings/output/listeners; N/N+1 tests всех лимитов, fail closed без traceback. |
| Browser freeze | Parser source/token bounds; Run button вместо выполнения на каждый keystroke, input≤128, bounded reducer; measured slow-device latency как отдельная acceptance. |
| Forged frontend success | Сервер принимает только source/version, registry chooses trusted validator; IR/events/outputs/passed/owner unknown request fields reject. |
| Fixture/state leakage | Fresh model every vector; learner не видит test-run identifiers, server secrets, DB handles; no state carried between sessions/runs; source не логируется. |
| Filter/event recursion | Call graph включает callback edges; recursion/cycles reject, registration only once, unsupported event reject; cap operations per event и per scenario. |
| Клиент/сервер disagreement | Golden+deterministic mutation differential corpus, semantic state/trace equality, rejected cases parity; no automatic acceptance по browser behavior. |
| Stale run/input response | Monotonic run ID в локальной UI state, ignore outdated computations, AbortController/generation guard для API; никакого frontend-created Completion. |
| Ownership/replay/unlock regressions | Existing guest/CSRF/Origin/rates/version/idempotency engine, synthetic cross-owner/conflict/lost-response/reload/unlock graph tests и publication snapshots. |
| Supply chain/parser defects | Exact pinned dependencies/hashes/license inventory/audits, no grammar recovery, reviewed exports; clean-install/CI tests. Parser output тоже проверяется как недоверенные данные. |

Adversarial corpus дополнительно: while/for/recursion, nested expressions до
N+1, massive comments/identifier/numeric/string literals, lone surrogates,
Unicode confusables, escaped property names, dense versus sparse arrays,
non-integer/out-of-range index, wrong arity/types, duplicate declaration/listener,
shadowing controls, unreachable forbidden nodes, dead branch attacks,
alias-based native object escape, huge filter/join output, stale event replay,
input paste/composition and 0/128/129-char inputs. Validation проверяет весь AST,
включая неисполняемые ветви, до evaluation.

## J-B: если владельцу нужен нативный DOM/произвольный JS

**НЕ выбран, НЕ реализован и НЕ разрешён этим пакетом.** Сохранение прямой
формулировки C-02 об отдельном origin требует отдельного proof-of-isolation.
Проектные требования: отдельный credential-free origin без app/API/cookies,
sandbox без same-origin/top-nav/popups/forms/downloads, минимальный reviewed
bootstrap script hash и отдельное review allow-scripts; CSP запрет сети/
connect/img/font/frame/object/form/base и отсутствие сетевых возможностей у кода.
Одной CSP недостаточно как доказательства network isolation. Worker без DOM
не решает задачу DOM; iframe с бесконечным циклом не гарантирует отзывчивость
parent. Нужен доказанный внешний лимит времени/памяти/CPU и уничтожение runtime,
не просто setTimeout внутри заблокированного event loop. Серверная grading
среда вне Django и app/DB host, одноразовая, без secrets/FS/сети, syscall/process/
output quotas, cleanup после каждого теста и fail-closed supervisor.

Если используется bridge: versioned exact schema, непредсказуемый run token,
≤4096bytes/message, ≤32messages/run, проверка event.source === currentFrame,
точный origin где доступен; null origin не принимать как достаточное условие.
Только известные bounded data records, никогда команды выполнения/DOM/URL.
Новый frame/run аннулирует предыдущие tokens/listeners; поздние/повторные/
unknown-field/oversize messages отвергать. Bridge success не создаёт Completion.
Условия J-B пока не доказаны; этот вариант блокирует реализацию, пока отдельный
пакет не будет подготовлен и утверждён. Не предлагать CSP/runner bypass.

## Решение и последствия

Владелец может утвердить J-A и точные тексты/рубрики пакета17, либо сохранить
нативный separate-origin подход и заказать J-B isolation design. Отсутствие
ответа не approval. До решения: контракты/модель угроз/review/локальные
исправления/проверки и Draft PR готовы к сдаче; JS02–07 не считаются runtime.

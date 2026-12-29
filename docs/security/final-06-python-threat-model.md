# FINAL-06A SECURITY — P-A на утверждение

**Current implementation clarification:** owner approved P-A/contracts in report25 and the redundant-quota evidence rule in [report31](../final-sprint/31-final-06b-quota-rule-approval.md). Exact limits/guards are unchanged. Runtime evidence is indexed by final-sprint/evidence/final06b-all-quotas.json; old PROPOSED/unfinished statements below describe the historical checkpoint. Trace overflow is fail closed, per explicit owner approval25, and never truncation.


29.12.2026. **PROPOSED, НЕ РЕАЛИЗОВАНО.** Связанное решение:
[точные контракты Python02–07](../final-sprint/22-python-universe-contract.md).
Ни parser, ни новый Python runtime, ни регистрации/публикация этим документом
не вводятся. Python01/v1 остаётся на прежнем узком AST validator.

## Границы доверия

Недоверенные source/JSON/строки Unicode → прежний API body/CSRF/Origin/guest/
version/owner/unlock/rate/idempotency gate → ограниченный preflight → CPython
AST как данные → полный allowlist → typed evaluator → независимые rubric
fixtures → server-owned Attempt/Completion. Никакой присланный browser trace,
IR, passed, stdout, owner или events не подтверждает Completion.

Client: отдельный tokenizer/parser/CST adapter/evaluator → bounded data
snapshot → фиксированные React-компоненты с escaped text. Сервер не импортирует
клиентскую реализацию и не доверяет её grammar/grade. Общими могут быть только
версионная схема данных, лимиты и fixtures, не исполнение или grading proof.
JS/CSS/HTML engines не объединяются с Python ради общего dispatcher.

Объекты модели — явные tagged scalar/collection/function-ID records.
Learner никогда не получает Python callable/AST object/exception/module,
JS prototype/native function/DOM reference. Dispatcher распознаёт фиксированные
AST формы, а не вызывает getattr, method по строке, arbitrary host dictionary
API, eval, exec, compile для исполнения, subprocess с learner source или imports.
`ast.parse` допустим только в AST-only режиме; возвращённое дерево никогда
не передаётся исполняющему compile. `ast.literal_eval` не нужен и не используется.

Доверенные oracle fixtures могут быть обычными заранее проверенными исходниками
в developer-only файлах с фиксированным manifest; inputs/outputs ограничены.
Это не endpoint для запуска source. Oracle не читает submissions/пользовательскую
БД/negative corpus, не импортируется production. Изменение manifest требует review.

## Parser decision record

| Вариант | Безопасность, лицензия, ограничения | Предложение |
| --- | --- | --- |
| CPython3.14 `ast.parse`, server | Штатная PSF-лицензия в существующем Python; не новая pip dependency. Parser сам по себе не sandbox. AST не проверяет все context/scope errors; глубокий ввод опасен. Нужны лимиты **до** parse и полный context check после. | Выбрать AST-only, mode exec, без optimize/исполняющего compile. Версию Python фиксирует существующий CI. |
| `@lezer/python`, client | Независимый Python grammar/CST, MIT. Npm показывает1.1.19, старый archived GitHub package.json1.1.18; это разные снимки. Требует common/lr/highlight, transitive versions/integrities надо зафиксировать. По умолчанию error recovery, поэтому strict mode и отказ при любом error/recovery node обязательны. CST не является валидатором семантики Python. | Предпочтительный кандидат, **не подключён к приложению**. Package-only metadata/tarball/license/strict probes ниже выполнены до checkpoint в разрешённом research scope. Полный parser conformance/resource gate — после approval до runtime integration; при провале представить замену владельцу. |
| Skulpt | Полный browser Python runtime и stdlib существенно шире нужного профиля; MIT с PSF/PyPy/Unicode notices для частей кода. Host integration и лишние capabilities требуют другого review; ограничение времени не доказывает fuel/memory. | Не выбирать: не нужен для typed AST/data модели. Не загружать CDN и не включать stdlib. |
| Pyodide / отдельный native runner | Другая модель исполнения/изоляции и стоимость загрузки; не анализировалась как утверждённая архитектура этого спринта. | Не выбирать и не добавлять implicit fallback. Требует нового checkpoint. |

Проверенные источники: [Python AST docs](https://docs.python.org/3.14/library/ast.html),
[Lezer project](https://lezer.codemirror.net/),
[npm package](https://www.npmjs.com/package/%40lezer/python?activeTab=code),
[archived upstream](https://github.com/lezer-parser/python),
[maintainer о strict/recovery](https://discuss.codemirror.net/t/nodes-in-tree/7839),
[Skulpt license](https://github.com/skulpt/skulpt/blob/master/LICENSE).
Первичное исследование источников дополнено isolated package-only review:
[tracked evidence](../final-sprint/evidence/final06-parser-research.json).
Npm registry подтвердил Python1.1.19/MIT; isolated lock разрешил lr1.4.14,
common1.5.7,highlight1.2.5. Для **всех4** tarballs SHA-512 сверены с lock,
прочитаны MIT LICENSE/package exports/scripts, нет install hooks/symlinks.
Npm audit isolated lock:0known advisories. LRParser config.strict по declarations
и реализации выключает recovery; это не одноимённый ContextTracker.strict.
В isolated ignored folder выполнен только parser-only probe:12starter/reference
и4полных альтернативы приняты без error nodes,3малых malformed fixtures
отвергнуты strict mode.
Ни Python execution,ни AST adapter/evaluator/application integration не создавались;
frontend package.json/package-lock.json и backend locks не изменены.
Это **не** полный package security proof/grammar conformance/resource gate и не
обещание отсутствия CVE. До integration сохранить notices в public/licenses,
exact production lock/integrities,повторить audit/build и независимый corpus.

## Pre-parser gate

Два независимых конечных линейных scanner, без регулярных выражений с
backtracking по source. Сначала type/raw length/UTF-8 check, затем scan с
ограниченным состоянием strings/comments/delimiters/indent stack.
Недопустимы NUL, lone surrogates, bidi controls, control characters кроме
LF/CRLF/tab в пределах отдельного диагностического отказа. Не нормализовать
source и не NFKC-переименовывать identifiers; имена в профиле ASCII
`[A-Za-z_][A-Za-z0-9_]{0,31}`, без ведущего/замыкающего dunder и shadowing
print/len/range. Unicode scalar строки разрешены без bidi/control.
Строковые **ключи** вроде `__class__` — данные и допустимы, не identifiers.

Имена, decimal integer literals (до7 цифр, без leading zero кроме0),
одинарные/двойные строки с escapes только `\\`, `\'`, `\"`, `\n`,
операторы профиля, delimiters и comments распознаются до общего parser.
Triple/raw/bytes/f/template strings, explicit backslash continuation,
hex/octal/binary/float/exponent/underscore numbers — valid-unsupported,
не переинтерпретируются. Implicit continuation внутри скобок поддерживается.
LF/CRLF, пустые строки, comments, финальная строка без LF допустимы.
Indent — только пробелы, по4 на block; tabs/mixed/другие шаги вне профиля
(не объявлять корректный Python с2spaces ошибкой языка). Несовпадающий dedent
или незакрытая строка/delimiter — definite syntax. Отступ внутри строки не
считается блоком; скобки в комментарии/строке не меняют nesting.

До ast/CST ограничить не только bracket depth: длинные unary/binary/bool/
comparison/call/subscript chains и длинные elif/statement chains тоже ограничены.
В одной logical statement допускается максимум32 operator/call/subscript/compare
tokens; максимум8 подряд unary/not, максимум8 последовательных elif, 64 logical
statements. Эти простые lexical bounds дополняют token/source cap; после AST
более точный node depth может отказать раньше. Ни успешный lexical scan,
ни CST без error node ещё не означает допустимую программу.

Уже распознанные запрещённые lexemes (attribute кроме точного dict.get, import,
while, async, comprehension, decorators, lambda, yield, class, try, global,
nonlocal, match, del, with, raise, assert, walrus, semicolon и т.д.) возвращают
unsupported до потенциально дорогого parser. Это не детектор всей грамматики.
При превышении любого раннего лимита parser не вызывается даже для диагностики.

## Точные предлагаемые лимиты

Все N/N+1 acceptance specs обязательны; менять лимиты без owner review нельзя.

| Ресурс | Точный предел, момент проверки |
| --- | --- |
| HTTP | Сохранить32KiB code /64KiB request body, прежние rates/CSRF/Origin и errors. Профильный8KiB отказ не ослабляет outer413. |
| Source | ≤8192 UTF-8 bytes и ≤8192 Unicode scalars, до encode-copy/general parser. Невалидный Unicode — безопасный отказ, без echo. |
| Lines / line length | ≤128 physical lines, каждая≤512 scalars; финальный LF не создаёт дополнительную physical line; пустой source обрабатывает прежний API. |
| Tokens | ≤1024, comments отдельно: суммарно≤1024 UTF-8 bytes. Token = identifier, keyword, literal, operator/delimiter, logical NEWLINE, INDENT, DEDENT; ENDMARKER, NL внутри скобок и comments не считаются. CRLF — один newline. |
| Lexical nesting | Delimiter stack≤12, indent/block stack≤8, per logical statement≤32 operator/call/subscript/compare tokens, unary chain≤8, elif chain≤8. |
| AST | ≤512 nodes, depth≤16 от Module=1; считать все ast child nodes, включая ctx/operator, не location metadata. После parse: iterative full walk до evaluator; fail closed на unknown type/field. CST adapter даёт ту же normalized node accounting. |
| Statements / names | ≤64 statements суммарно (Assign/AugAssign/Expr/If/For/FunctionDef/Return); ≤16 уникальных имен bindings на module/function scope, parameters и loop targets включены; identifier≤32 ASCII chars. Общие bindings≤64, function names входят в module scope. |
| Functions | ≤4 top-level def в общем профиле, ≤2 в07; arity≤3; call depth≤4. Ацикличный graph до исполнения, runtime depth guard на каждом вызове. |
| Numbers | Только int abs≤1000000; bool отдельный tag. Литералы≤7digits с проверкой magnitude; промежуточные результаты тоже в диапазоне. Нет float/complex/**/shift/bitwise, bool arithmetic/int indexing не поддерживаются. |
| Strings | ≤128 Unicode scalars и ≤512 UTF-8 bytes на значение; после escapes. Не поддерживать string multiply/concatenate/format, slicing. Операции equality/membership тарифицируют проверенные символы. |
| Collections | List≤32 homogeneous scalar (str/int/bool), dict≤32 distinct str keys -> int values, range≤32 элементов. Нет nested collection, sets/tuples/comprehensions/generators. Duplicate dict literal keys отвергаются как unsupported profile, не объявляются invalid Python. |
| Heap | ≤64 живых collection objects/run (учитывая аргументы/локальные/временные), ≤2048 scalar slots в коллекциях суммарно, ≤65536 UTF-8 bytes суммарно в живых scalar strings/keys/values/bindings. Проверить projected size **до** создания/роста, не рассчитывать на host GC. |
| Loop | For nesting≤2. Каждый iterable≤32, range length посчитать bounded integer arithmetic до выделения/начала; step!=0. Совокупно≤1024 loop body entries на **весь fixture**, через все функции и вызовы; пустые loops0. Counter не сбрасывается на вложенном цикле/call. |
| Fuel | ≤8192 charged steps/fixture, включая полный AST validation + node evaluation, primitive op, итерации, вызовы, проверенные scalar slots/chars при сравнении/membership/serialization. Нельзя amortize элементный цикл в один host call. Остаток общего бюджета передаётся каждому call. |
| Attempt | ≤16 trusted fixtures, суммарный fuel≤131072. Parse/validate один раз на attempt; стоимость validation вычитается из каждого fixture budget, чтобы паритет с preview оставался воспроизводимым. |
| Result | ≤16 print calls, каждый print ровно один scalar; stdout + visible state/return≤4096 UTF-8 bytes до allocation, newline учитывается. Serialized full fixture result≤8192 UTF-8 bytes; collection entries сохраняют порядок, без AST/source/host repr. |
| Trace | ≤64 snapshots/fixture, каждый encoded≤8192bytes, суммарно≤65536bytes; при превышении trace quota — **fail closed** до добавления snapshot (утверждение25), без усечения или продолжения allocation. Trace limit не сбрасывает fuel. |
| Logical memory | Source+normalized AST+heap+outputs+trace wire representation≤262144bytes/fixture; accounting проверять инкрементально до добавления. Parser/host object RSS не равен размеру serialization: отдельно measured allocation delta≤8MiB для Python parsing+fixture, ≤16MiB browser heap delta на отдельном исследовательском gate. |
| Performance | Acceptance: parse+fixture≤50ms, full attempt≤500ms на описанном CI CPU; guards в evaluator fail closed, benchmark p50/p95/max и worst-case fixtures. Не обещать OS preemption synchronous parser. Мemory/time acceptance measured, не hard host sandbox quota. |

Если Lezer/CST, bounded preflight или allocation benchmark не выполняет лимит,
это blocker реализации/публикации, а не основание молча поднять предел.
Heap accounting освобождает временные значения только по явному ref-liveness
модели; допускается консервативный отказ раньше лимита, но N-boundary test
обязан создавать достижимый случай ровно на каждом установленном пределе.
Чтобы не выдавать measured RSS за гарантию, аппаратный OS memory/CPU cap не
заявляется: bounded программа выполняется как data model с вышеперечисленными
лимитами, не как arbitrary Python. Server worker concurrency/load/rate limiter
остаются отдельным deployment gate, имеющийся DB writer lock не расширяется.

## Семантика и полная AST-проверка

Allowlist node families: Module, Assign (одна target), AugAssign (+ только int),
Expr только print/call, Constant int/str/bool, Name, List, Dict, Subscript,
BinOp + - * // %, UnaryOp + - not, Compare == != < <= > >= in/not in,
BoolOp and/or, If, For (simple Name target, без else), FunctionDef, arguments/
arg, Return, Call, Attribute **только** direct Name.get с exact dict tag,
Load/Store и соответствующие operator records. Списки разрешённых полей
проверяются на server AST и normalized client nodes. Звёздочки, type params,
annotations, decorators, defaults, kwargs, nested def отсутствуют.

Некоторые грамматически корректные AST context недопустимы как Python:
return вне def, duplicate parameters, assignment/call target, local resolution.
Проверять явно, не считать `ast.parse` доказательством executable syntax.
Нельзя вызывать исполняющий compile для «проверки» source.

Типы: bool отделён от int в арифметике, range, index, rubric return. Реальный
Python допускает bool как int, но это **unsupported учебного профиля**, не
ложная реализация `True+1` или `a[True]`. Equality/order сравнивают одинаковые
scalar tags; смешанные bool/int/str вне профиля, не искусственное false.
Условия/and/or/not работают только с bool и сохраняют short circuit.
Int multiplication сначала проверяет bounds операндов/проектируемого результата;
никакого enormous integer/string allocation. // и % повторяют floor semantics
Python для обоих знаков; zero divisor даёт runtime feedback.

List indexing поддерживает -len…len-1, отрицательный индекс нормализуется;
out-of-range runtime, slicing unsupported. Aliasing имён сохраняется: assignment
списка/словаря не копирует его, запись видна всем alias. Fixture inputs один раз
клонируются на входе модельным serializer с сохранением alias graph; значения
между fixtures не разделяются. Нельзя копировать коллекцию при каждом read.
List size methods отсутствуют; index writes не меняют размер. Dict insertion
order и overwrite semantics Python; membership/get не меняют словарь.
Прямой absent key — runtime error; `.get` возвращает default. Строковый ключ
никогда не становится host attribute/JS prototype lookup.

Python scoping: module globals + function locals, **без block scope** у if/for.
Имя, присваиваемое в функции где угодно, локально во всей функции, включая
неисполняемую ветвь. Read before assignment — runtime error, не fallback в
globals. Function parameters — locals; globals read-only из функции;
global/nonlocal и nested functions запрещены. For target после непустого loop
сохраняет последнее значение; после пустого нового target не существует.
Range создаёт bounded range record, не host range object для learner;
одноразовый iterator model повторяет stop-exclusive positive/negative step.
Нельзя добавлять поведение собственного языка для облегчения реализации.

## Почему Python-05 завершается за ограниченное число шагов

Это обязательное доказательство дизайна, которое реализация должна подтвердить
guards/tests. В allowlist нет while, generators, comprehensions, recursion или
динамического вызова. У каждого for до входа проверяется iterable cardinality≤32;
range length вычисляется по start/stop/step без материализации. Размер списка
не меняется: методов роста/удаления нет. Максимальная loop nesting2 сама по себе
даёт≤32×32 внутренних итераций на один вложенный участок; последовательных
участков может быть несколько, поэтому **дополнительно** общий счётчик body
entries на fixture отказывается перед входом1025. Этот счётчик принадлежит
fixture и передаётся во все helper calls, не создаётся заново на function/loop.

Каждое исполнение node/primitive/итерации уменьшает общий finite fuel8192;
дорогие встроенные операции проверяют размеры до allocation и тарифицируют
элементы/символы. Ацикличность call graph и depth4 исключают unbounded call
paths; source/AST finite. Следовательно, ни один путь поддерживаемого evaluator
не может продолжать работу после исчерпания конечного бюджета. Wall-clock
guard лишь дополнительная защита, не основание этого вывода. Для parser это
доказательство не применяется: его bounded-input/shape/conformance/allocation
и performance gate независимы, host OS preemption не заявляется.

Call graph включает все прямые calls, в том числе мёртвые ветви; function
values, closures/recursion не поддерживаются. Loop guard суммируется в calls.
Функции объявляются/доступны с обычным порядком выполнения module def;
никакого JS-style hoisting. Return прерывает вложенные if/for данного вызова;
отсутствующий return даёт tagged None, который rubric07 отклоняет. Print(None)
вне этого профиля. Parameters mutation допустима моделью по обычной alias
семантике, но rubric07 отвергает изменения input в том числе через alias/helper.

## Угрозы и отказ

| Угроза | Защита и evidence после approval |
| --- | --- |
| Host escape/dunder/introspection | Ни одного callable/object handle; exact AST/call allowlist, str keys typed records, no getattr/import/class/attribute chains. Dead branch corpus. |
| FS/network/env/secrets | Нет соответствующих capability в evaluator; no process/shell/stdlib/source imports. Static sink scan плюс zero network/browser isolation instrumentation. |
| Parser stack/allocation DoS | Byte/token/line/lexical shape caps до parse, strict CST no recovery, AST size/depth после. N/N+1 со spy, подтверждающим отсутствие parser invocation при preflight reject. |
| Nested loops/range/recursion | <=32 iterable, <=2 nesting,1024 total entries,8192 fuel, acyclic calls/depth4. Counter передаётся helper, не reset. Native time не единственная защита. |
| Collection/number/output expansion | Projected heap/value/result limits до операции; no nested collections/**/string multiplication. Unicode4byte и alias fixtures. |
| Divergent semantics | Независимый server/client corpus state/stdout/return/errors/fuel, trusted CPython oracle для references/alternatives/semantic fixtures, no negative execution. |
| Forged preview success | Прежний exact Attempt API; сервер принимает code/version и сам оценивает. Unknown fields, stale version, foreign owner, CSRF/Origin/replay tests. |
| State/input leaks | Fresh environments, explicit serializer, no source in DB/logs/localStorage/cache, no globals across runs; fixture permutation/reset/alias tests. |
| XSS/UI sinks | Fixed React text/rows, no HTML/style/URL insertion из Python. Старые HTML/CSS sandbox/CSP не меняются, no message bridge. |
| Stale UI/races | Source+mission+version+fixture generation key; synchronous run snapshot связан с input, при edit/reset discarded. API AbortController/uncertain retry механизм сохраняется. |
| Publisher/progress corruption | Один transaction.atomic publisher с exact baseline01/lesson guards; dry-run/drift/missing validator rollback; repeat всех старых publishers и PK/version/Completion/replay snapshots. |
| Supply chain | Exact packages/lock/integrity/licenses/audits, no CDN/runtime download; parser returns untrusted nodes. Audits snapshot, не security proof. |

Error surfaces: fixed criterion/message, максимум одной primary error на compile/
model failure, никаких source excerpts/host exceptions/paths/stacktraces.
Parser MemoryError/RecursionError и model counters — complexity; malformed
syntax — syntax; unimplemented construct — unsupported; division/index/key/
type/local-uninitialized — runtime. Deadline guard не должен превращать
превышение лимита в неправильный ответ или сохранять Completion.

## Исторический список gates предложения P-A

Реализация/автоматизированная приёмка: [report32](../final-sprint/32-final-06b-completion.md), утверждённое уточнение доказательств: [31](../final-sprint/31-final-06b-quota-rule-approval.md). Ниже исходный список proposal, а не текущий перечень блокеров. Manual/physical QA NOT RUN; production infrastructure остаётся вне scope.

Owner approval; actual Lezer package/security/conformance proof; реализация
P-A; N/N+1/heap/time/parity/native tests; browser/device/a11y/pedagogy; infrastructure
TLS/backup/restore/ACL/scheduling/shared rate limiting. Production readiness,
merge, deployment и Release этим предложением не утверждаются.

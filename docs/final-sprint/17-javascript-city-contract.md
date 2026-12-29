# FINAL-05A — JavaScript City: полный пакет решения

**APPROVED COUnT, 29.12.2026, на HEAD `30b96be39b93a042de932a120199dc346fdaca87`.**
Владелец прямо закрыл checkpoint J-A и разрешил FINAL-05B, включая parser
dependencies, js_bounded и virtual DOM/events. Дополнительные требования:
стандартная семантика поддерживаемого JavaScript, различение unsupported/syntax,
native oracle на доверенных fixtures, доказательство N/N+1, полный regression
и hosted CI; без физической приёмки, Python, merge/deployment/Release.
[Реализация и фактические результаты](20-javascript-city-implementation.md).
Вводные формулировки «предлагается/до утверждения/не runtime» ниже описывают
историческую поставку05-A; технические контракты JS02–07 остаются утверждёнными.
JS01/v1, его grammar, check_type `js_greeting`, PK, Completion и зависимость
html-01 сохраняются буквально. Runtime остаётся HTML7/CSS7/JS1/Python1 =16/29.
Основа — [утверждённый контракт C-01/C-02](06-content-contract.md).
Все тексты/учебные примеры ниже созданы для Easy Learn; авторство исторического
материала/дизайна сохранено. Assets и сторонние учебные задачи не добавляются.

## Одно решение владельца

Предлагается **J-A: ограниченный AST → типизированная детерминированная модель**,
без исполнения произвольного JS, virtual DOM capabilities для JS06/07, fixed
React controls для интерактивной иллюстрации. Это новая доверенная реализация
интерпретатора и замена указанного в C-02 отдельного preview origin на
декларативную модель событий. Поэтому реализация **остановлена по контрольной
точке задания**, а не начата под видом обычного validator.

Утверждение должно включать весь этот контракт, [threat model](../security/final-05-javascript-threat-model.md),
новый `js_bounded` check_type только JS02–07/v1, диапазон языка и лимиты,
виртуальные DOM/events для 06/07, точные рубрики/альтернативы, граф ниже и атомарный
publisher. Никакой runtime code, dependency или capability JS02–07 сейчас нет.
Если нужна настоящая browser DOM execution, вариант J-B требует отдельного
origin/runtime review; он не считается утверждённым вместе с J-A.

## Общие правила будущего языка J-A

В UI: «Учебная модель JavaScript: поддерживает только перечисленные конструкции.
Предпросмотр — иллюстрация. Завершение подтверждает сервер». Показывать доступные
конструкции и фиксированный шаблон, отличать incomplete/syntax, unsupported,
resource limit, wrong behavior. Не говорить, что запрещённый профиль — неверный JS.

Программа разбирается как данные. До AST: source ≤8192 UTF-8 bytes (общий API
лимит32KiB сохраняется; 8193..32768 — фиксированный feedback limit, без interpreter),
≤1024 tokens, lexical nesting≤12, string≤128 Unicode scalar values,
comments≤1024 bytes, numeric literal≤6 decimal digits. Разрешены ASCII имена,
кавычки ' или ", пробелы/комментарии. В строках разрешены только escapes
кавычек обоих видов и обратной косой черты; Unicode/hex/control escapes запрещены.
Semicolon обязателен после declaration/assignment/return/expression; не после
function/if blocks. Braces обязательны для if/else/functions. Без ASI/recovery.
Примеры ниже соблюдают этот профиль; альтернативы — только в его пределах.

AST allowlist: Program, VariableDeclaration(let/const), Identifier, Literal
(строка, finite integer, boolean), ArrayExpression (плотный, без spread),
ExpressionStatement, AssignmentExpression (`=`/`+=`), BinaryExpression (`+`,
`-`, `===`, `!==`, `<`, `<=`, `>`, `>=`), IfStatement, BlockStatement,
FunctionDeclaration, ReturnStatement, CallExpression и **только известные**
MemberExpression. `+`/`-` только integer arithmetic, без неявной конкатенации;
сравнения одинаковых типов; без coercion, truthiness/object equality. If принимает
boolean; string matching case-sensitive, без trim/locale/case folding/regex.
Signed values только результат arithmetic; UnaryExpression `-` только integer
literal для `return -1;`. Результаты integer в [-1000000,1000000], не JS infinity.

Member access: array `[nonnegative integer]`, `.length`, `.indexOf(string)`,
`.filter(namedFunction)`, `.join(string)`; string `.includes(string)`;
console.log(scalar) и mission-specific virtual controls. Нельзя вычисляемый
string member, произвольный property, chain, prototype или функцию как значение.
Array index должен существовать; indexOf возвращает первый индекс или -1,
filter сохраняет порядок, join separator только `", "`. Callback filter получает
только строку и возвращает boolean. `const` запрещает переназначение binding,
но разрешает предусмотренное изменение элемента массива. Все scalar outputs
выводятся escaped text: boolean как true/false, number как десятичная строка.

Семантика: lexical scopes, без hoisting переменных; function declarations
в начале логически регистрируются, вызов до их позиции разрешён только из
конечного event plan после полного разбора. Функции могут читать разрешённые
top-level bindings текущего run и собственные locals/parameters; вложенные
функции и escaping closures не поддерживаются. Функции только top-level, параметры
distinct, ≤2. Нельзя shadowing имён controls/builtins/fixture inputs; неизвестный
identifier — отказ. Top-level binding/function names свободны, кроме обязательных
input/control/output identifiers ниже; число bindings≤16/functions≤4.
Функции передаются в filter/addEventListener лишь по известному имени. Call graph
ацикличен, включая implicit filter/event calls; recursion/mutual recursion reject.
Нет loops, async, Promise, timers, classes, constructors, this, new, import,
export, destructuring, arrow, template literals, objects, getters, computed
property names, delete, eval/Function, globalThis/window/parent, network/storage.
Каждая миссия дополнительно сужает этот список до изученных конструкций.

Сервер создаёт новое состояние на каждый test vector и событие replay; результат
клиента не принимается. Общие лимиты evaluator/интеракции — в threat model.
Точный parser dependency выбирается и pin/hash/license-review выполняется после
утверждения, до реализации; отсутствие согласованного bounded parser блокирует
runtime. Нельзя подменять JS parsing Python exec/eval или регулярками всего языка.

## Версии, граф и данные

| ID | Название | Version | Непосредственные prerequisites |
| --- | --- | --- | --- |
| javascript-02 | Счётчик шагов | 1 | javascript-01 |
| javascript-03 | Запас воды | 1 | javascript-02 |
| javascript-04 | Список находок | 1 | javascript-02 |
| javascript-05 | Поиск на карте | 1 | javascript-03, javascript-04 |
| javascript-06 | Фильтр находок | 1 | javascript-04, javascript-05, html-05 |
| javascript-07 | Интерактивный путеводитель | 1 | javascript-01–06 |

Новые рёбра JS05←JS03 и JS06←HTML05 уже приняты C-02, но сейчас отсутствуют
в registry: применять только при будущей публикации новых миссий. JS01 не меняется.
Не начинать Python и не применять сейчас его утверждённые будущие рёбра.
Существующий API body `{code, content_version}`, CSRF/Origin/Idempotency-Key,
Attempt/Completion, registry и capability guard переиспользуются. Publisher
`publish_javascript_city` после реализации: atomic/dry-run/repeat/exact guards,
добавляет шесть глав и миссий без duplicate, сохраняет JS01 и все старые PK,
versions/Completion/replay; любой drift/missing validator откатывает весь пакет.

## JS-02 — Счётчик шагов

**Цель:** число в переменной, чтение прежнего значения и его обновление.
**Теория для ученика:** `let` даёт имени изменяемое значение. В `steps = steps + 3;`
сначала читается прежнее число справа, затем новое сохраняется слева. `=` —
присваивание; `+` складывает числа. Число пишется без кавычек; console.log
показывает текущее значение. `const` подходит значениям, которые не переназначают.
**Задание:** путешественник прошёл 4 шага, затем ещё 3. Обнови `steps` и выведи
его один раз. Сохрани начальные 4 и прибавление 3; не подставляй готовую семёрку.

Starter:
```js
let steps = 4;
steps = steps + 0;
console.log(steps);
```
Подсказки: 1. Начальное число уже верное. 2. Измени прибавляемое число на 3.
3. Обновление: `steps = steps + 3;`.

Эталон:
```js
let steps = 4;
steps = steps + 3;
console.log(steps);
```
**Альтернативы:** `steps += 3;`, `steps = 3 + steps;`; whitespace/comments/quotes
в пределах общей грамматики. **Профиль:** только let declaration, числовые
literal/+ и одно присваивание, один log; без массивов, функций, условий/DOM.
**Серверные критерии:** `initial` ровно одно mutable `steps=4`; `update` одно
последующее обновление, читающее steps и прибавляющее3; `output` единственный
log читает steps, final binding=7/output=[7]. Никакой проверки по regex-тексту.
**Положительные:** эталон, += и 3+steps. **Отрицательные:** starter→4;
`console.log(7);` без обновления; строка `"4"`; initial=7; второе log.
**Adversarial:** huge integer, repeated assignments/tokens, console.constructor,
prototype access, malformed comment/Unicode identifier, неизвестный global.
**Preview:** escaped список числовых состояний 4→7 и stdout, без выполнения JS.

## JS-03 — Запас воды

**Цель:** boolean сравнение и две ветви, в том числе равенство на границе.
**Теория:** `water >= 3` истинно при трёх и большем количестве литров. `if`
выполняет блок при true, `else` — при false. Выполняется ровно одна ветвь.
`>` не включает равенство; текст результата остаётся в кавычках.
**Задание:** при запасе от3 вывести «Можно идти», иначе «Нужна вода».
Строка `const water = 5;` — демонстрационный вход: проверка также подставит
0,2,3,4 и10 до интерпретации. Не меняй эту декларацию и не печатай оба ответа.

Starter:
```js
const water = 5;
if (water > 3) {
  console.log("Нужна вода");
} else {
  console.log("Можно идти");
}
```
Подсказки: 1. При3 путь уже разрешён. 2. Нужно >= и правильный порядок ответов.
3. В первой ветви log("Можно идти"), во второй log("Нужна вода").

Эталон:
```js
const water = 5;
if (water >= 3) {
  console.log("Можно идти");
} else {
  console.log("Нужна вода");
}
```
**Альтернативы:** `3 <= water`, `water < 3` с обратным порядком ветвей.
**Профиль:** const fixture, одно if/else, integer comparisons, scalar log,
без функций, массивов, assignment и иных calls. **Критерии:** `input` immutable
water declaration=5; `branches` обе ветви и зависимость condition от water;
`boundary` на [0,2] stdout=[Нужна вода], [3,4,5,10] stdout=[Можно идти]. Fixtures
заменяют binding в trusted environment, не source string. **Положительные:**
три названные формы. **Отрицательные:** >3 ошибается на3; >=2 на2;
константный log проходит один пример, но не весь набор; отсутствие else.
**Adversarial:** assignment вместо comparison, undefined/NaN/coercion,
malformed nested conditions, fixtures через prototype/global access.
**Preview:** platform-owned select воды 0/2/3/4/5/10 и текст выбранной ветви;
изменение select сбрасывает execution state, никогда не создаёт Completion.

## JS-04 — Список находок

**Цель:** массив строк, индекс с нуля, изменение существующего элемента.
**Теория:** `["Карта", "Камень", "Фонарь"]` содержит три значения. Индекс0
указывает первое, индекс1 — второе. `finds[1] = "Компас";` меняет второй элемент;
`finds.length` остаётся3. const защищает имя массива от переназначения, но не
элемент. Индекс за границей в этом учебном профиле запрещён.
**Задание:** замени только «Камень» на «Компас», выведи второй элемент и длину
двумя console.log в этом порядке, сохрани остальные находки.

Starter:
```js
const finds = ["Карта", "Камень", "Фонарь"];
finds[0] = "Компас";
console.log(finds[1]);
console.log(finds.length);
```
Подсказки: 1. Отсчёт начинается с0. 2. Второму элементу соответствует1.
3. Замени индекс присваивания на1.

Эталон:
```js
const finds = ["Карта", "Камень", "Фонарь"];
finds[1] = "Компас";
console.log(finds[1]);
console.log(finds.length);
```
**Альтернативы:** индекс через `const index = 1;`, локальное имя index свободно;
let finds вместо const допускается, но переназначение массива не допускается.
**Профиль:** string arrays, integer index/length, scalar assignments/log;
никаких methods/functions/conditions. **Критерии:** `array` начальный точный
массив; `replace` ровно один write existing index1; `preserve` final array
[Карта,Компас,Фонарь]; `output` два log reads дают [Компас,3].
**Положительные:** эталон и локальный index. **Отрицательные:** starter; index2;
готовый массив сразу; hardcoded вывод без reads; length=100; добавление элемента.
**Adversarial:** sparse arrays, negative/huge index, string key __proto__, spread,
constructor, cyclic values. **Preview:** три фиксированные строки с индексами,
состояние до/после и escaped stdout; learner markup отсутствует.

## JS-05 — Поиск на карте

**Цель:** именованная функция, параметры, поиск первого совпадения и -1.
**Теория:** функция получает данные в параметрах. `items.indexOf(query)`
возвращает индекс первой точно совпавшей строки или -1. Индекс0 — корректная
находка; -1 означает отсутствие. `return` возвращает значение вызывающему коду.
При пустом массиве искать нечего. Функция должна работать с переданными данными,
а не только с одним примером.
**Задание:** дополни `findPlace(items, query)`, верни первый индекс или -1,
не изменяй массив. Demo после функции можно оставить; grader отдельно вызывает
её с указанными примерами.

Starter:
```js
function findPlace(items, query) {
  return 0;
}
console.log(findPlace(["Парк", "Музей"], "Музей"));
```
Подсказки: 1. Используй оба параметра. 2. indexOf уже умеет вернуть -1.
3. `return items.indexOf(query);`.

Эталон:
```js
function findPlace(items, query) {
  return items.indexOf(query);
}
console.log(findPlace(["Парк", "Музей"], "Музей"));
```
**Альтернативы:** сохранить индекс в local const и return; явная if ветвь
`if (index === -1) { return -1; } else { return index; }`; параметры можно
переименовать последовательно. **Профиль:** ≤2 функции, declarations/return,
indexOf, comparisons/if, без loops/recursion/filter/DOM. **Критерии:** `function`
ровно findPlace с2 параметрами; `search` typed return integer, не mutation;
`cases`: ([Парк,Музей],Парк)→0, (тот же,Музей)→1, (тот же,Озеро)→-1,
([],Парк)→-1, ([Парк,Парк],Парк)→0, ([""],"")→0, ([Парк],парк)→-1,
([Озеро,Парк,Музей],Музей)→2. Ограничение каждого массива≤32, строки≤128.
Demo stdout не критерий, function result проверяется сервером на свежих данных.
**Положительные:** эталон/локальная переменная/явный if. **Отрицательные:**
return1, return query, поиск в захваченном demo массиве, последний дубликат,
изменение items. **Adversarial:** рекурсия/взаимные вызовы, strings constructor,
typeof tricks, function escaping, gigantic arrays/output. **Preview:** выбор
фиксированного теста, показ параметров/return как текста без eval.

## JS-06 — Фильтр находок

**Цель:** отфильтровать массив функцией и связать input event с текстом списка.
**Теория:** filter вызывает predicate для каждого элемента, оставляет те, где
результат true. `place.includes(query.value)` проверяет подстроку с учётом
регистра. Пустая строка входит в любую строку. query.value — текст поля;
input срабатывает после ввода и вставки, включая клавиатуру. addEventListener
связывает событие с именем функции, без скобок вызова. textContent показывает
текст, не HTML; join(", ") соединяет строки через запятую. Это ограниченная
учебная DOM-модель, не доступ к странице Easy Learn.

**Задание:** в готовом шаблоне input#query (label «Поиск находок», подсказка
«Регистр важен»), p#list (aria-live polite), используй готовый places.
Оставь query/list bindings и стартовый вызов; дополни predicate, вывод списка
и подписку. Пустой запрос показывает все находки; нет совпадений — пустой текст.
Шаблон не редактируется, HTML/CSS ученика в этой миссии нет.

Starter:
```js
const places = ["Парк", "Музей", "Порт"];
const query = document.querySelector("#query");
const list = document.querySelector("#list");
function matchesQuery(place) {
  return false;
}
function applyFilter() {
  const matches = places.filter(matchesQuery);
  list.textContent = "";
}
applyFilter();
```
Подсказки: 1. Predicate возвращает place.includes(query.value).
2. Вывод — matches.join(", "). 3. Добавь
`query.addEventListener("input", applyFilter);` перед стартовым вызовом.

Эталон:
```js
const places = ["Парк", "Музей", "Порт"];
const query = document.querySelector("#query");
const list = document.querySelector("#list");
function matchesQuery(place) {
  return place.includes(query.value);
}
function applyFilter() {
  const matches = places.filter(matchesQuery);
  list.textContent = matches.join(", ");
}
query.addEventListener("input", applyFilter);
applyFilter();
```
**Альтернативы:** имена predicate/handler/local matches свободны; промежуточная
const для query.value/join. Только один input listener; без arrow/inline handler.
**Профиль:** grammar JS05 плюс filter/includes/join и exact virtual controls,
без index writes, произвольного document API, innerHTML, style, keyboard listener.
**Критерии:** `fixture` точные places и selectors; `event` единственный listener
input у query, handler arity0, predicate arity1; `filter` сохранён порядок,
callback зависит от item/query; `render` textContent из computed matches;
`sequence` mount ""→«Парк, Музей, Порт», затем input «П»→«Парк, Порт», «Му»→«Музей»,
«zzz»→"", ""→все, «<img>»→"", «п»→"". Повтор «П» даёт тот же список.
Тот же план на fixture [Озеро,Музей,Парк] и пустом массиве проверяется в trusted
binding override, явно объяснённом ученику. Demo places нельзя менять в source.
**Положительные:** эталон, локальные промежуточные const. **Отрицательные:**
starter; только стартовый вызов; click вместо input; hardcoded список;
всегда true; возврат всех при zzz; пропавший startup render.
**Adversarial:** selector body/#app/API, query.value write, forged event payload,
listener multiplication, recursive handler, HTML в query, 129-char input,
повтор запуска без сброса. **Preview:** fixed React input и escaped список
в parent, learner IR — только данные trusted reducer. Keyboard/input/paste
обрабатывает платформа. Никаких learner callbacks, DOM nodes или postMessage.
Это требует утверждения изменения preview относительно строки C-02.

## JS-07 — Интерактивный путеводитель

**Цель:** соединить массив, состояние, функции, условие и события в мини-проект.
**Теория:** переменная visible хранит текущий список, функция update заново
вычисляет его из исходных данных и запроса. Один handler обновляет текст и
число результатов вместе. Условие с length===0 позволяет показать понятное
пустое состояние. Повторный одинаковый ввод должен давать одинаковый результат;
очистка возвращает все элементы. Счётчик — число результатов, не число нажатий.
**Задание:** на фиксированном template JS06 добавлен output#count с label
«Найдено». Самостоятельно допиши matchesQuery/update, подпишись на input и
вызови update при старте. Нет совпадений — «Ничего не найдено» и0. HTML/CSS,
доступные имена, label/live-region и элементы предоставляет платформа.

Starter:
```js
const places = ["Парк", "Музей", "Порт"];
const query = document.querySelector("#query");
const list = document.querySelector("#list");
const count = document.querySelector("#count");
let visible = [];
function matchesQuery(place) {
  return false;
}
function update() {
  count.textContent = 0;
}
```
Подсказки: 1. Обнови visible через filter и predicate includes.
2. При length===0 покажи пустое состояние, иначе join; count равен length.
3. Свяжи query/input с update и отдельно вызови update при старте.

Эталон:
```js
const places = ["Парк", "Музей", "Порт"];
const query = document.querySelector("#query");
const list = document.querySelector("#list");
const count = document.querySelector("#count");
let visible = [];
function matchesQuery(place) {
  return place.includes(query.value);
}
function update() {
  visible = places.filter(matchesQuery);
  if (visible.length === 0) {
    list.textContent = "Ничего не найдено";
  } else {
    list.textContent = visible.join(", ");
  }
  count.textContent = visible.length;
}
query.addEventListener("input", update);
update();
```
**Альтернативы:** condition `visible.length > 0` и обратные ветви; handler и
predicate/local identifiers свободны, visible обязательный mutable state;
count write в каждой ветви при том же результате допускается. **Профиль:** JS06
плюс одно global visible assignment в handler, length comparisons/if и count
write. Никаких новых native DOM APIs или arbitrary мини-сайта.
**Критерии:** `state` исходные данные неизменны, visible равен filter result;
`functions` именованный predicate и handler; `event` ровно input listener и
startup call; `empty` conditional length и правильный текст; `count` число
реальных результатов; `sequence` start→[все,3], П→[Парк/Порт,2], Му→[Музей,1],
zzz→[пустое состояние,0], ""→[все,3], повтор П→2, «<script>»→0,
«п»→0, «П»→2. Trusted override arrays: [], [Парк], [Парк,Парк],
[Порт,Музей,Парк] — порядок/дубликаты/счёт сохраняются; поле после replay
остаётся сфокусировано, не теряет query/caret. Границы длины input 0/128/129.
**Положительные:** эталон и обратная ветвь >0. **Отрицательные:** starter;
накапливать visible вместо recompute; count++ на каждый input; stale count
после zzz; hardcoded3; нет initial update; mutation places; только click.
**Adversarial:** глобальные объекты/cookie/storage/fetch/Function/constructor,
выход результата за лимит, cycles/events recursion, forged completed,
replay от старого run, input с markup/surrogates, polluted prototype.
**Preview:** та же виртуальная модель JS06 плюс текстовый count и empty-state;
React rendering escaped, темы и reduced-motion платформы. Keyboard tab order:
editor → Run → input → check; live outputs не двигают focus. Проверка server-owned.

## Приёмочные условия после утверждения

Для каждой пары id/v1: structured positive/negative/adversarial fixtures,
reference/start/hints schema и test vectors должны стать машинными пакетами.
До approval они являются **спецификацией**, а не выполненными тестами.
Фронтенд и сервер независимо реализуют один typed IR contract; differential
corpus проверяет parse/reject/outputs/state/event trace и лимиты. Source
отправляется прежним API, клиентские outputs/IR/passed запрещены.

Проверить Django/frontend/build/system/migration/dependency gates, все16 прежних
миссий, API CSRF/Origin/replay/version/rates/owner, publication rollback/dry-run/
repeat/PK+Completion snapshots; все7 JS learning cycles и unlock graph. Browser
Chromium/Firefox/Edge при доступности, 320/390/768/1366, light/dark, reduced motion,
keyboard/paste/reset/stale response, ноль learner network/DOM access. В disposable
DB цель HTML7/CSS7/JS7/Python1 =22/29. Отдельно отметить недоступные браузеры и
невыполненную human/physical-device/pedagogy/a11y приёмку.

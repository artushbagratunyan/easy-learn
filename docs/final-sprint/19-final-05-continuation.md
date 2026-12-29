# Продолжение FINAL-05 и граница FINAL-06

**Актуализация05-B:** approval J-A на HEAD30b96be получен, реализация
JS02–07 выполнена. [Фактические результаты](20-javascript-city-implementation.md).
Пункты «после approval» ниже — исполненный план/история; FINAL-06 остаётся
только будущим этапом и в текущей задаче не начинается.

29.12.2026. Этот план не разрешает новую реализацию до решения владельца.

## Ближайший checkpoint

Принять/исправить [пакет17 J-A](17-javascript-city-contract.md) и
[threat model](../security/final-05-javascript-threat-model.md). Решение включает
виртуальные DOM/events вместо native separate-origin JS06 preview, exact language/
limits, тексты/рубрики/альтернативы, версии и утверждённые C-02 dependencies.
При выборе native JS сначала отдельный J-B isolation design; срок ожидания
или цель22/29 не считается разрешением обойти checkpoint.

## FINAL-05B после approval

| Шаг | Проверяемый результат |
| --- | --- |
|1. Зафиксировать exact approved commit пакета/решение |Значения и границы не дрейфуют при реализации; JS01 untouched |
|2. Выбрать parser после license/hash/dependency review |Linear preflight, bounded AST; no recovery, no code execution; language spec согласована с parser semantics |
|3. Создать шесть machine-readable packets/golden corpus |Теория/starter/hints/reference/criteria/prereqs/positive/negative/adversarial из approved17, эталоны проходят, starters отклоняются |
|4. Server typed evaluator + mission validators |Explicit registry(id,v1), js_bounded, deterministic fixtures/events/fuel/output limits; no eval/native user code |
|5. Independent client parser/evaluator + fixed UI |Exact IR parity, no learner DOM/code sinks; keyboard/input/paste/reset/focus, dark/light/reduced motion; message bridge не нужен |
|6. Atomic publisher + graph updates |Dry-run/repeat/drift rollback; old PK/version/Completion snapshots, C-02 JS05/06 edges, no Python change |
|7. Full regression + browser/API phase |All prior16 plus7 JS cycles, owner/replay/CSRF/limits/source privacy; disposable catalog22/29 и JS7/7 |
|8. Evidence/independent review/Draft PR refresh |Exact HEAD hosted CI, honest BLOCKED/NOT RUN, новый approval только при существенном отклонении |

Подключать к существующим MissionPage/capabilities/Attempt API, не создавать
параллельный progress/lesson/player engine. JS01 не переводить на новый parser
и не считать его старое Completion новым навыком. Если реальный grammar/renderer
не покрывает цель, обновить пакет для review, не менять approved rubric ради tests.

## FINAL-06 — только следующий план

Начать отдельным заданием после успешного FINAL-05 и решения владельца.
Python01/v1 сохраняется; подготовить полные Python02–07 contracts по
утверждённой последовательности06, bounded AST threat model либо отдельный
isolated runner. Python user code никогда не исполняется в Django.
C-02 дополнительное ребро Python05←Python02 применять только в той фазе.
Цель будущего FINAL-06: Python7/7, каталог28/29; final01 остаётся отдельным
FINAL-07. Accounts/gamification/deployment/Release не добавляются автоматически.
Никакого Python-контента/validator/registry изменения в текущем FINAL-05.

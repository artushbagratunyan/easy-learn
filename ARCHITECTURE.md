# Easy Learn — актуальная архитектура FINAL-07B

Реализованы HTML7/7, CSS7/7, JavaScript7/7, Python7/7 и final-01/v1: **runtime29/29 после явной публикации в одноразовой БД**. Обязательная автоматизированная приёмка FINAL-07B завершена. Точный окончательный SHA, run и SUCCESS3/3 hosted CI закрепляются в report35/PR48; прежний зелёный SHA не подменяет финальный.

React/Vite на JavaScript + Django/DRF + SQLite; прежние contributor ownership,
artwork и лицензии сохранены. Четыре учебных мира,7миссий каждый, и одна общая
final-01 без пятого мира. HTML01/v2, остальные28миссий/v1. lesson/track финала
null; related_tracks=html/css/javascript/python,order29.

## Каталог и публикация

Registry задаёт stable IDs/prerequisites и явные check types; поддержка проверяется
по ID+version+check_type, не выбирается произвольным import из DB. Opt-in atomic
publishers добавляют контент после baseline, без implicit публикации на import.
`publish_final_mission` требует все28поддерживаемых текущих версий, точные связи,
контент и validator. Dry-run откатывает всё; drift/missing dependency/validator
блокируют публикацию. Повтор и повтор старых publishers сохраняют PK/progress.

## Проверка и границы доверия

HTML — strict HTML5 data validators; CSS — tinycss2/finite IR; JS — independent
bounded typed AST esprima2/Acorn; Python — CPython AST-only + independent
Lezer/client typed evaluator. Learner source не исполняется через eval/exec/
Function/host DOM и не получает FS/network/storage capability. Эти механизмы
не переписывались для финала.

Final `code` — JSON-строка ровно {html,css,javascript,python}; envelope32KiB,
HTTP body64KiB, JS/Python8KiB, общий500ms и все более строгие прежние guards.
Одна композиционная функция последовательно вызывает неизменённые07validators;
любой fail/limit запрещает общий Completion. Не новый runtime/runner.

Четыре отдельных preview: HTML typed/empty sandbox/strict CSP, CSS fixed template/
enum/hash-only CSP/native integrity, JS virtual controls/fixed React UI, Python
bounded illustration. Нет общего learner DOM, сырых HTML/CSS/JS sinks или bridge.
Исходники/trace не попадают в trusted execution, Attempt DB, replay или логи.

## Progress и UI

Прежний GuestActor/Attempt/MissionCompletion/AttemptReplay, native Django sessions,
writer lock, transaction, CSRF/Origin/rates/version checks сохраняются. Final-01
явно разрешён без lesson; остальные28проверяются по прежним схемам. Четыре07
prerequisites транзитивно требуют все28текущих Completions. Итоговый Attempt
проверяет исходники заново; старые зачёты служат только unlock.

Final world_progress:track=null,total1,completed0|1,next=null; это не пятый мир.
Экран29/29 требует fresh ready GET progress,29completed и четыре7/7worlds.
Reload восстанавливает факт прохождения; неуспешный replay exercise его не стирает.
Client abort/generation guards и immutable key/body защищают uncertain retry.
Guest idle30/max90дней, retention90дней для Attempts, replay24ч сохраняются.
Черновики четырёх редакторов — только память страницы.

## Проверки и ограничения

Новых таблиц/миграций/зависимостей нет. [Security self-review](docs/security/final-07-implementation-review.md),
[фактическая приёмка](docs/final-sprint/35-final-07b-completion.md),
[API](docs/api-contract.md), [runbook](docs/final-sprint/36-final-07-local-runbook.md).
Logical heap != OS RSS; bounded profiles не обещают полный язык. Headless tests
не доказывают manual/device/a11y/pedagogy acceptance. PostgreSQL/хостинг/домен/
production-инфраструктура отложены владельцем; merge/Release/deployment отдельно.
[Полный исторический архитектурный документ](docs/history/final-07a/ARCHITECTURE.md)
сохранён; его старые статусы не являются текущими.

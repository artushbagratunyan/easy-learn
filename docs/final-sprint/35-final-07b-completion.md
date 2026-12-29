# FINAL-07B — «Единый путеводитель экспедиции»

Реализация по явно утверждённому владельцем контракту33 на e4cc25c/PR48.
**Обязательные автоматизированные технические критерии — PASS.**
HTML7/7 +CSS7/7 +JavaScript7/7 +Python7/7 +Final1/1 = **29/29**.
Локальные gates завершены; implementation CI на `bc37485` — SUCCESS3/3.
Техническое закрытие FINAL-07B на100% требует также SUCCESS3/3 окончательного
документного HEAD; его точный SHA/run/jobs фиксируются в
[PR48](https://github.com/artushbagratunyan/easy-learn/pull/48), не подменяются
промежуточным зелёным SHA. Ниже окончательные результаты проверки runtime-кода.
Нормальная явная атомарная публикация в одноразовых БД достигла29/29.
Это не публикация в рабочую learner DB, не merge, не deployment и не Release.

## Что реализовано

- final-01/v1, lesson/track=null, order29, related_tracks=все4 мира.
- Четыре редактора и независимые существующие безопасные preview07.
- Неизменённые HTML07/CSS07/JS07/Python07 серверные рубрики, объединённые
  одной проверкой. Четыре исходника в одном bounded JSON code envelope.
- Один Attempt и один Completion. Все28 предшествующих текущих версий
  обязательны по исходному рекурсивному графу. Старые зачёты лишь открывают вход.
- Карточки на карте и в «Все миссии», прямой маршрут final-01,
  возврат из уроков и финальный экран с серверным подтверждением29/29.
- Независимые reset/preview, адресная обратная связь, последовательные hints,
  keyboard/focus/reduced motion, обе темы и responsive layout.
- Неизменённые idempotency/version/actor lock/CSRF/Origin/rates/retention.
  Replay восстанавливает тот же ответ; новый GET progress подтверждает текущий
  экран завершения. После неуспешного повторного прохождения старый зачёт остаётся.

## Проверки и evidence

| Gate | Состояние |
| --- | --- |
| Django | PASS146/146, полный набор |
| Frontend | PASS96/96 |
| Production build | PASS, итоговый production build;198modules |
| Новые тесты final | 10backend +3frontend; каждый из28 prerequisites,4независимых rubric failures, envelope/HTTP boundaries,500ms fail-closed, replay/progress/publisher |
| Нормальная публикация29/29 | PASS в Django test DB и в owned browser lab; без подмены registry/validators |
| Chrome159.0.8154.113 / Firefox159.0 / Edge159.0.4402.78 | PASS итоговый final suite во всех3;10theme/viewport checks на каждый browser; completion focus/visibility, index navigation/shared progress, fresh-progress503 fail-closed |
| Каждый browser final suite | 28реальных успешных Attempts, финальная UI/API проверка, uncertain retry/replay/reload, обе темы×5viewports, keyboard, CSP/parent/network/CSRF/Origin/ownership/version/rate |
| Full existing security/browser regression | PASS, локальный exit0; исходные security/HTTP/pilot/presentation/HTML/CSS/JS suites, все3браузера; CSS2568exact parity/768UI и JS1040exact parity/982UI на browser |
| Python parser/model/resource/native/allocation regression | PASS hosted Backend:312parser,1200differential,79native fixtures/10trusted sources,40quota records/76source cases,577heap comparisons,allocation и исходный30-run8192fuel benchmark; численные caps не менялись |
| Python Universe UI/API regression | PASS Chrome/Firefox/Edge; по43fixture и10theme/viewport checks;7реальных Python завершений, old progress/reload/retry/replay/isolation |
| Cold client resource gate | PASS hosted33runs; p95=27ms/max27.6ms,heap1544408bytes против неизменных50ms/16MiB (измерение этого CI run, не гарантия на любой машине) |
| System/migration/production-settings/dependency audits/legacy upgrade | PASS: check, no migration drift, pip check, disposable legacy upgrade, synthetic production settings; npm/PyPI/OSV0known advisories; прежние HSTS domain policies deferred |
| Hosted CI | [run52585783518](https://github.com/artushbagratunyan/easy-learn/actions/runs/52585783518) SUCCESS3/3 на implementation/test SHA bc37485. Окончательный delivery SHA/run/3job conclusions закреплены в PR48 после нового полного CI; предыдущий SUCCESS не заменяет этот gate |
| Manual/physical QA | NOT RUN, не подменяется headless evidence |

Машинный снимок: [final07b-results.json](evidence/final07b-results.json):
три свежих browser reports финала/Python/CSS/JS, counts, source SHA256 и
список неизменённых protected runtime/limits/lock files. Локальные итоговые
logs: `.wave30-qa/final07-full-security-final.log`,
`final07-final-browsers-final.log`, `final07-python-browsers-final.log`,
`final07-full-backend.log`, `final07-full-frontend-final.log`,
`final07-build-final.log`, `final07-{npm,python}-audit.log`.
Screenshots: `.wave30-qa/final07-browser/*-{dark,light}-{390,1366}.png`,
`*-completed-{390,1366}.png`; реальные headless снимки, не макеты.
Скриншоты desktop/mobile completion просмотрены после исправления focus/scroll. Новый browser lab использует
существующий `run_python_browser_gate.py --final-mission`, marker/port ownership,
случайные временные keys и одноразовую БД. БД и собственные процессы удаляются
после проверки. Чтобы изолировать независимые batch suites, rates сбрасываются
только в owned test DB; неизменный production лимит10/min отдельно проверяется.
Рабочие learner данные не читались и не изменялись; рабочие DB не заменялись,
все публикации выполнялись только в одноразовых проверочных DB.

Ранние проблемы проверки зафиксированы как failures, а не PASS: первая версия
нового harness читала число редакторов до загрузки частей (исправлено ожиданием);
Firefox внутри desktop sandbox не стартовал из-за Windows registry API
(вне ограничения headless suite прошёл); первый общий Django вызов из корня
нашёл0тестов и не считается gate — полный набор выполнен из backend.
Два полных прогона остановились на обнаруженных навигационных регрессиях:
дублирующий continue-lesson класс (исправлен отдельным final link только у07)
и лишние progress reads, исчерпавшие неизменный120/min read budget в плотном
presentation batch. Финальная карточка теперь использует progress вместо
отдельного catalog fetch, разделяет готовый progress с MissionIndex и не
дублируется на главной. Точечный `--presentation-only` с прежними assertions
PASS: все6viewport/обе темы, touch simulation/delayed catalog/reduced motion.
Диагностика429 сохранена; assertions и rates не ослаблялись.
Более быстрый hosted layout batch по-прежнему достигал read120/min; независимые
viewport cases теперь получают отдельное read-window в строго проверенном
owned disposable пути. Это расширяет прежнюю изоляцию между test phases,
не меняет app limiter. Исходный backend test проверяет120разрешённых GET и
121-й429; все прежние UI assertions и rate/concurrency gates сохранены.

## Сохранение прежнего состояния

Десять новых backend tests проверяют dry-run/repeat/rollback, missing dependency
и missing validator, payload/relationship drift. Старые publishers повторены
после финального publisher; прежние Challenge PK/version,28Completions и Attempts
сохраняются. Final payload не меняет ни одной из28рубрик. Учебные исходники и
private trace не сохраняются в DB/replay/logs; source sentinel scan включён.

## Ограничения и незавершённая ручная приёмка

Это утверждённое bounded портфолио, не свободная HTML/CSS/JS страница и не
Python backend ученика. Исходники/черновики живут в памяти страницы и исчезают
на reload; сервер хранит гостевой прогресс. Guest idle30дней/max90дней; cookie
нельзя автоматически перенести между устройствами. HTML/CSS CSP и native CSS
integrity остаются fail-closed; HTTPS/localhost нужен для Web Crypto.

Общий envelope32KiB, body64KiB, JS/Python8KiB, aggregate500ms и все более
строгие прежние guards сохранены. Логическая heap-модель не равна OS RSS;
Windows scheduler/load может дать time-limit refusal. Нет поднятия caps или
обещания произвольного Python/JavaScript. Публичные эталоны не anti-cheat.

Отдельно остаются: физические PC/телефон/планшет с реальной клавиатурой;
screen reader/полная a11y/контраст приёмка; проход независимым новичком и
педагогическое ревью; независимый security review. Хостинг/домен/PostgreSQL и
production-инфраструктура отложены владельцем до отдельного аудита; работа
над ними не начата. Существующие production open gates не объявляются закрытыми.

## Последовательная интеграция после отдельного решения

Все PR остаются Draft/open; никакого auto-merge. Подтверждённая цепочка:
44(CSS)→45(remediation)→46(JS)→47(Python)→48(final). Сначала утверждение
владельцем результатов; затем по одному PR, сохраняя авторские коммиты:

1. PR44 `feature/final-sprint-04 → dev`.
2. PR45 перенаправить на dev после merge44, проверить фактический diff/HEAD/CI.
3. PR46 аналогично после45; PR47 после46; PR48 после47.
4. На каждом шаге проверить отсутствие пропавших изменений/конфликтов,
   ancestry, exact-HEAD3/3 CI и ключевые публикационные/progress smoke checks.
5. После интеграции — отдельный разрешённый PR `dev → main` и новый exact-HEAD
   gate. Merge/promotion и тем более Release/deployment требуют нового решения.

Не squash/rebase/force-push общую цепочку; не переписывать историческое авторство
Hayk/Artush/COUnT. Накопленные PR44–47 этой работой не редактируются.
Подробности реализации/безопасности: [review](../security/final-07-implementation-review.md),
[локальный runbook](36-final-07-local-runbook.md),
[утверждённый контракт](33-final-07a-contract.md).

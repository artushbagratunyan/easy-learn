# FINAL-04 — утверждённый план и исторический журнал FINAL-04A

**FINAL-04B:** весь пакет на HEAD16aa445 явно утверждён COUnT. Повторные
согласования не требуются в пределах этих рубрик/границ. Текущая реализация
CSS7/7, публикация16/29 и evidence описаны в [report13](13-css-kingdom-implementation.md).
Разделы ниже сохраняют исходный план и историю 04A; отметки NOT IMPLEMENTED /
10/29 относятся к тому документационному этапу, не к текущему runtime.

**FINAL-04A — только контент/security design.** Точные JSON/rubrics и threat model
ещё ожидают одного решения COUnT. Runtime сохраняет HTML7/7 и 10/29. Этот PR
не регистрирует/не публикует CSS-02–07, не меняет пакеты/схему/API/данные/main,
не начинает FINAL-05. Новый preview helper под docs — воспроизводимый static
research probe, не production component и не learner CSS parser.

## 1. Handoff и одно утверждение

Ветка `feature/final-sprint-04` от `origin/dev`
`746c18e5c44f2e9c4b538829d09cda8033c6c0bb`. Перед работой дерево было чистым.
PR42/43 merged; main `65cd96b32114ce9ecb8004b58514990512bccf1e`. Расхождения с
историческими статусами подробно записаны в [контракте](11-css-kingdom-contract.md).

Пакет одного ревью:

- [Сводная таблица всех шести миссий и общая грамматика](11-css-kingdom-contract.md#2-одно-ревью-всех-шести-миссий).
- [02](../learning/final-04/css-02-v1.json), [03](../learning/final-04/css-03-v1.json),
  [04](../learning/final-04/css-04-v1.json), [05](../learning/final-04/css-05-v1.json),
  [06](../learning/final-04/css-06-v1.json), [07](../learning/final-04/css-07-v1.json).
- [Threat model, static hash profile и 30 adversarial cases](../security/final-04-css-threat-model.md).

**Decision: APPROVED на HEAD16aa445.** Получено одно явное утверждение всего
пакета и разрешение полной реализации в существующих ветке/PR #44.
Внутри одобренной реализации routine dependency pinning/edits не требуют повторного
архитектурного проектирования, если язык/допуски/границы неизменны. Изменение рубрик,
доменов, sandbox/CSP или переход на другой preview origin требует отдельного review.

## 2. FINAL-04B — конкретная последовательность

| Шаг | Изменения после утверждения | Проверяемый выход |
| --- | --- | --- |
| 0 | Зафиксировать точное owner approval и revision пакета | Статус approved без изменения смысла CSS01 |
| 1 | License/compatibility/OSV review tinycss2 и CSS Tree, exact hash locks | Python3.14/Node24 install, audits; никаких CDN/runtime downloads |
| 2 | `backend/apps/learning/css_check.py`: bounded lexical preflight, library AST, per-mission IR/rubrics | Shared 36+60 corpus и S01–30; ни regex stylesheet parser, ни browser на каждый Attempt |
| 3 | Explicit validators/registry пары CSS02…07/v1, check_type css_structure | Unknown ID/type/version fail closed; CSS01 validator/source/type/Completion неизменны |
| 4 | Frontend CSS AST/IR module, fixed manifest builder и отдельный `CssPreview` | Никакого source в DOM/CSSOM; exact hash/static attrs; old HTML CSP byte-for-byte |
| 5 | Extend missionCapabilities и current common mission UI только для known CSS pairs | Public fields прежние; hints/errors/keyboard/actual-width labels, без rewards |
| 6 | Atomic `publish_css_kingdom --dry-run`, six records + chapters; known lesson prefix | Snapshot старых PK/rules/relations/version/Completion/replay; повтор/dry-run/refusal без потерь |
| 7 | Separate browser/API phase после старых 10 миссий | CSS7/7, total16/29; prereqs/version/replay/security/geometry |
| 8 | Full quality gate, docs/evidence точного HEAD, Draft PR | CI green; ручная QA owner-deferred, merge/release отдельно |

Новых сущностей БД и endpoint для preview не нужно. Source остаётся в `{code,
content_version}`; guest-session/progress/attempts API, Idempotency-Key и HTTP
семантика сохраняются. Парсер запускается как bounded data-only код; никакого
JS/Python/CSS execution в Django. Client-only IR не отправляется как proof.

## 3. Публикация и legacy preservation

Исходный CSS lesson slug `css-foundations`, title «Первые стили». Его существующий
content из intro payload должен быть точным prefix нового composite lesson.
В отличие от HTML, `publish_intro_missions` сейчас ожидает только исходный CSS
content через seed_record: в FINAL-04B добавить распознавание **только exact
approved extended CSS lesson**, чтобы повторная intro публикация не отказала
на легитимном полном lesson и не обрезала главы. Не делать произвольное startswith
acceptance и не затирать пользовательские правки. Другие intro lessons неизменны.

Новый publisher проверяет tracks/lesson/css01 public fields/private rules/relations,
registered validators всех новых пар, exact IDs/order/versions/prerequisites;
создаёт только отсутствующие записи/связи, не меняет смысл/PK/version css01.
Полная транзакция покрывает шесть chapters и missions; на ошибке последней миссии
откатить все предыдущие. Dry-run обязан сравнить before/after, включая FK/M2M.
Публичный API использует прежний allowlist; developer `private_criteria`, reference,
test source и CSP manifest не раскрываются как новые поля Challenge.

Не трогать существующие человеческие SQLite/ключи/Completion FINAL02/03; будущий
CSS pilot использует новый явно выбранный isolated path. Никакого автоматического
seed/update неизвестной пользовательской базы. Generic UI не объявляет 16/29,
пока реальный disposable published catalog не содержит все шесть проверяемых CSS.

## 4. Обязательные тестовые спецификации FINAL-04B

- New tests: 36 positive/60 negative JSON cases, S01–30 с per-profile variants,
  AST differential, parser recovery/escape/unknown tokens/domains, exact IR и
  полный отказ без частичного sanitizing. Допуски case/number/alias/explicit tracks
  должны одинаково работать на server/client.
- Before/after старые HTML/css01/JS01/Python01 data/Attempt/Completion/replay;
  publication repeat/dry-run/drift/rollback/missing validator; guest unlock граф,
  developer-field API minimization (not secrecy), stable public API schema.
- HTTP: owner/CSRF/Origin/version409/body/source413/rate429, exact retry body/key,
  replay/conflict, expired guest/idempotency TTL, concurrency/disk fail-closed,
  retention cleanup, synthetic backup restore и planned native key rotation.
- Browser: current 10-mission gate, отдельная 16-mission phase; actual API
  verdicts, reload, hints, rejected starter, old Completion; measured geometry,
  widths240/320/390/600/601/768/1024, keyboard height460, themes/reduced motion.
  Ноль frame external requests/popups/downloads/navigation effects/storage leaks;
  raw source не попадает в trusted DOM, stylesheet или saved source/logs.
- Утверждённый профиль: exact CSP hash+bytes (включая CRLF/minifier), fixed HTML
  integrity, unknown enum/profile fail closed, parent response+child meta CSP AND;
  контент HTML preview остаётся с style-src none.
- Full a11y/independent beginner review и production infrastructure evidence —
  отдельные release gates. Текущие ручные ПК/Android **NOT RUN (owner-deferred)**;
  не повторять запрос и не превращать это решение в PASS.

Ожидаемые будущие команды (в этом PR новых команд публикации нет):

```text
frontend: npm ci, npm test, npm run build, npm audit --audit-level=low
backend: hash-locked install, pip check, audit_python.py
manage.py: check, makemigrations --check --dry-run, test
tools: check_production.py, check_learning_upgrade.py
future: publish_css_kingdom --dry-run, repeated publication in disposable DB
future: run_security_gate.py --final-sprint --pilot --html-island --css-kingdom
```

`--css-kingdom` — **предлагаемое** расширение runner, сейчас его нет. Не удалять
старые три-/шести-/семи-/десятимиссионные стадии, менять реальные rates или
отключать legacy tests ради новой 16-mission стадии.

## 5. Исследовательский probe FINAL-04A

[Исходник](../learning/final-04/research/preview-architecture-probe.mjs) загружает
только фиксированные JSON constants, выбирает reference enum slots и генерирует
локальный ignored HTML. Не читает learner DB, не подключает CSS parser, не
импортируется приложением и не публикует контент. 25 checks на Edge/Chromium
159.0.4402.78 PASS: 21 fixed-fixture viewport config + 4 CSP cases. Включены
216px card, computed typography18/600/27, grid3/1 breakpoint600/601, opaque
parent/storage, fixed hash inheritance и запрет unhashed style/сетевых попыток.
Это исследование архитектуры, не mission acceptance и не полный adversarial corpus.

```powershell
$env:CSS_PROBE_BROWSER_PATH='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node docs/learning/final-04/research/preview-architecture-probe.mjs
```

Результат `.wave30-qa/final04/architecture-probe.json`, ephemeral `probe.html`;
private/user данных нет. Без env используется установленный Playwright Chromium.
Никаких автоустановок/загрузок браузера или изменения UI/курсорных действий.
Прямой page.setContent закрывал context на этом Windows; file navigation завершила
probe. Новый AST parser, CSS runtime/browser matrix и human acceptance — NOT RUN.

## 6. Журнал применимых проверок документационного PR

План проверки FINAL-04A: JSON/schema/relationship/hash/links consistency,
frontend tests/build/audit, Django tests/check/migration drift, production и
upgrade harnesses, dependency audit, **существующий** full HTML/security/browser
gate, hosted CI на точном pushed HEAD. Новые dependencies/runtime не добавляются.

Результаты на этом пакете:

| Проверка | Результат и предел доказательства |
| --- | --- |
| JSON/public schema, actual registry prerequisites, hints, 36/60 test specification counts, enum domains/maps, static SHA-256/CSP и local links | PASS; это consistency, не выполнение CSS parser |
| Diff backend/frontend/tools/.github относительно origin/dev | Пустой; runtime/dependencies/locks/HTML и css01 не менялись |
| Django suite | 99/99 PASS на существующем runtime |
| Frontend suite / production build | 69/69 PASS / PASS |
| Django check / migration drift | PASS / No changes detected |
| Production settings harness / disposable legacy upgrade | PASS; реальные HSTS/domain/TLS/ACL/scheduler требуют deployment evidence |
| npm audit / pip check / Python audit | 0 known vulnerabilities / PASS / no known advisories reported; snapshot текущих неизменённых locks |
| Existing full security/browser gate | PASS, exit0; baseline three/six/seven/ten mission phases, presentation, API concurrency, retention, backup/restore, source privacy |
| Available real browser engines, headless | Chrome159.0.8154.113 / Firefox159.0 / Edge159.0.4402.78 PASS для существующих runtime-миссий |
| Candidate static preview architecture helper | 25/25 PASS в Edge159.0.4402.78; только fixed fixtures/CSP/geometry, не learner CSS parser |
| New CSS parser/rubrics/publication/browser acceptance | NOT IMPLEMENTED / NOT RUN, pending owner approval |
| PC / physical Android | NOT RUN (owner-deferred); не запрашивались повторно, не PASS |

Выполненная команда regression: `.\\.venv\\Scripts\\python.exe tools/run_security_gate.py --final-sprint --pilot --html-island`.
Новая CSS стадия не добавлялась. Existing gate использует одноразовую БД, реальные
пилотные базы/ключи не изменяет. Local logs: `.wave30-qa/final04/{django,frontend,gate}.log`,
`architecture-probe.json`. Дополнительный статический consistency helper лежит в
этом ignored research directory. Число 25 не обозначает 25 пройденных CSS миссий.

Static research PASS нельзя подменять зелёной строкой новых CSS validators.
Точный delivery HEAD и hosted CI URL — в final handoff и Draft PR; main/dev merge,
release/tag не выполняются. Hosted результат проверяется после push на точном
HEAD, старый CI HTML milestone не выдаётся за CI этого PR.

## 7. Условие завершения и следующий шаг

FINAL-04A завершён, когда один Draft PR в dev содержит весь согласованный по
структуре пакет, его review table и честные результаты применимых checks.
Следующий шаг — одно решение COUnT о **точных** рубриках и threat model. Только
после него начинается FINAL-04B с пунктов 1–8. FINAL-05 не начинается.

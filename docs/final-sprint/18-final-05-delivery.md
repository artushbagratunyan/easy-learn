# FINAL-05 — сдача на архитектурной контрольной точке

**Историческая сдача05-A.** Владелец позднее утвердил J-A на HEAD30b96be,
checkpoint CLOSED; актуальная реализация22/29 и проверки — [report20](20-javascript-city-implementation.md).

29.12.2026. База `7a769fd29aade29f528a90c93f482d32424a2eb1` (PR45), ветка
`feature/final-sprint-05`. Проверенный код исправлений:
`c7a99932b6badd56dff720de70fb50e0f142c3bf`; последующие коммиты — документация.
HEAD/CI Draft PR следует проверять live, не выводить из локального PASS.

## Поставлено

- [Независимое ревью PR44/45](16-final-05-cross-review.md), точная цепочка и
  локальные исправления CSS diagnostics/CI integration-base filter.
- [Полный JS02–07 контракт](17-javascript-city-contract.md): цели/теория/задания,
  starters/hints/reference, альтернативы/серверные критерии/positive/negative/
  adversarial, preview/language/версии/prerequisites.
- [Threat model](../security/final-05-javascript-threat-model.md): bounded AST,
  typed evaluator, virtual DOM/events, конкретные quotas, trusted rendering,
  server authority и требования к native runtime при отказе от ограниченной модели.
- [Матрица](02-mission-readiness-matrix.md) и [план продолжения/FINAL-06](19-final-05-continuation.md).

**05-B не начат:** новая модель доверия и изменение JS06 preview требуют
утверждения по прямой контрольной точке задания. Документационные examples
не подключены к runtime; registry/capabilities/API/БД/миссии не изменены.
Это завершённый пакет сдачи допустимой pre-approval части, не достижение22/29.

## Реальный каталог

| Мир | Реализовано/публикуется в disposable DB | После будущего approved05-B |
| --- | --- | --- |
| HTML | 7/7 | 7/7 |
| CSS | 7/7 | 7/7 |
| JavaScript | 1/7 | 7/7 |
| Python | 1/7 | 1/7 |
| Final | 0/1 | 0/1 |
| Всего | **16/29** | **22/29 — цель, НЕ результат этой сдачи** |

Seed/Wave31/intro/HTML/CSS публикации, dry-run и повтор старых publishers выполнены
в одноразовой SQLite через full gate; snapshot tests сохраняют старые PK,
версии/Completion/Attempt/replays. Пользовательские БД/ключи не использовались
для публикации. JS01 contract/progress не менялись.

## Фактические проверки

Windows, Python3.14.5, Node24.14.1, Django5.2.20, Vite7.3.8.
Использовано существующее hash-locked virtualenv/node_modules; чистая
переустановка npm ci/Python locks локально **NOT RUN**, dependencies не менялись.

| Проверка | Результат | Доказательство/граница |
| --- | --- | --- |
| Исходная регрессия | PASS |106 Django,75 frontend на исходном HEAD45 |
| Django tests | PASS |manage.py test --noinput:106/106; test DB создаётся/удаляется Django. Backend код не менялся после запуска |
| Frontend final | PASS |npm test:76/76, включая новый regression незакрытых delimiters/comments и resource/profile rejects |
| Production build | PASS |181 modules, JS447.70kB/gzip136.83kB |
| Django system checks | PASS |No issues |
| Migration drift | PASS |No changes detected |
| pip check | PASS |No broken requirements |
| Python PyPI/OSV audit | PASS |Все10 установленных distributions без известных advisories на момент запроса |
| npm audit --audit-level=low | PASS |0 vulnerabilities на момент запроса |
| Production settings harness | PASS с DEFERRED |HSTS includeSubDomains/preload ждут domain/deployment review; реальный TLS не проверен |
| Legacy content/schema upgrade | PASS |tools/check_learning_upgrade.py: v1→migrations0003/0004→v2→Wave31, dry-run/repeat, IDs preserved |
| CSS corpus consistency | PASS |768 golden vectors, включая105 finite states |
| CSS manifest consistency | PASS |Fixed assets/hashes совпадают с reviewed packets |
| Новые документы | PASS syntax/links only |12 starter/reference blocks проверены node --check без исполнения; относительные ссылки пакета существуют. Это не функциональные JS02–07 tests |
| Client/server CSS parity | PASS |768 golden +1800 deterministic mutations =2568 точных IR comparisons |
| Full security gate | PASS для доступного Chrome; дополнительные browsers BLOCKED |Exit0; tools/run_security_gate.py --final-sprint --pilot --html-island --css-kingdom |
| Chromium engine / installed Chrome | PASS |Chrome159.0.8154.113 headless, явный executable override; это не packaged Playwright Chromium |
| CSS browser phase | PASS |768 UI corpus,210 enum/theme geometry checks, live01→07, lost-response/replay409, catalog16, source privacy |
| HTML/JS01/Python01 learning cycles | PASS |Старые Wave2/21/30/31 + pilot/final-sprint/HTML04/HTML-completion stages; старые rubric unchanged |
| Guest / CSRF / Origin / idempotency | PASS |HTTP20 same-key→1×201/19×200, одна Attempt/Completion;4 distinct keys→4 Attempts/один Completion; purge/replay/backup/concurrency; foreign Origin403; source/body413; stale409/rate429 |
| Preview isolation | PASS |Empty sandbox, CSP, parent/cookie/storage/popup isolation; zero external requests, escaped feedback/source; learner sentinel absent in disposable SQLite/logs |
| Responsive/themes/reduced motion | PASS automated |Desktop/tablet/mobile viewport/height checks, light/dark, keyboard smoke; CSS600/601 boundary. Эмуляция размеров не физическое устройство |
| Firefox | BLOCKED |Совместимый executable ожидаемой Playwright версии не установлен; произвольная подстановка другого build не выполнялась |
| Edge | BLOCKED |Executable есть, launch завершается “Target page, context or browser has been closed” |
| JS02–07 validators/preview/limits/parity/runtime22 | NOT RUN |Нет утверждённой архитектуры и реализации; adversarial specifications не tests PASS |
| Human PC/physical Android/beginner/full a11y | NOT RUN |Owner-deferred прежних фаз; новые проверки не выполнены |

Первый sandbox launch не нашёл Playwright executable в sandbox cache. Повтор с
установленным Chrome через документированные WAVE2_CHROMIUM_PATH и
WAVE21_CHROMIUM_PATH завершил весь gate, без изменения assertions/production
настроек. Первые dependency audits блокировались DNS sandbox; повтор с разрешённым
сетевым доступом дал указанные PASS. Audit не отключался.

Локальные сырые артефакты (ignored, не пользовательские данные):
`.wave30-qa/final05-security-gate.log`, `.wave30-qa/final04b/*-css-kingdom.json`,
`.wave30-qa/final03/completion/*-html-island.json`,
`.wave30-qa/final-sprint/*-browser-results.json`. Компактная копия свежих
browser reports — [evidence](evidence/final05-browser-results.json).

## Остаточные риски и условия продолжения

1. J-A parser/interpreter и virtual DOM/events — новая доверенная реализация;
   модель предложена, security не доказан до кода/negative tests/differential corpus.
2. Нативный DOM/произвольный JS требует отдельного J-B design/isolated runtime,
   не ослабления CSP или выполнения learner code в Django/trusted DOM.
3. Firefox/Edge не проверены в этой среде. Нужен отдельный доступный browser job;
   exit0 общего runner не делает их PASS.
4. Локальные checks не заменяют hosted CI exact PR HEAD, clean install, независимое
   security/pedagogy/a11y review, physical-device acceptance или production evidence.
5. Retention scheduler/TLS/ACL/backup/restore/load/shared limits и инфраструктура
   остаются по [плану14](14-production-readiness-plan.md).

Никаких merge main/dev/PR44/45, deployment, Release, accounts, gamification
или Python Kingdom. Source branches44/45 сохраняются. Следующий шаг требует
одного архитектурного/content решения по пакету17+threat model.

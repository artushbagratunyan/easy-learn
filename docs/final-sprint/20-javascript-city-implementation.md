# FINAL-05B — JavaScript City 7/7

29.12.2026. Работа в существующей `feature/final-sprint-05` / [Draft PR46](https://github.com/artushbagratunyan/easy-learn/pull/46).
COUnT прямо утвердил J-A и точные [контракты17](17-javascript-city-contract.md)
на HEAD `30b96be39b93a042de932a120199dc346fdaca87`, разрешил реализацию без
дополнительного checkpoint. JS01/v1 и все старые миссии сохраняются.

**Реализовано:** HTML7/7, CSS7/7, JavaScript7/7, Python1/7; final0/1.
После атомарной публикации в одноразовой БД — **22/29 =75,9%**.
Это состояние проверяемого feature runtime, не main/dev/staging/production.
Физическая/ручная приёмка по заданию **NOT RUN**, не PASS.

## Поставка

Шесть полных [machine-readable пакетов](../learning/final-05/javascript-02-v1.json),
теория/инструкции/starter/3hints/reference/альтернативы/критерии/version/prereqs;
общие corpus и N/N+1 fixtures. esprima2 server parser, отдельные typed interpreter
и rubrics, explicit validators/registry `js_bounded`. Acorn client parser и
независимый evaluator, fixed React preview без learner execution/DOM capabilities.
Одна действующая MissionPage/progress/Attempt архитектура; не новый player engine.
JS06 virtual input/filter/list и JS07 state/count/empty/reset/focus.

Публикация: после прежних seed/Wave31/intro/HTML/CSS команд выполнить
`manage.py publish_javascript_city --dry-run`, затем `publish_javascript_city`.
Все шесть миссий/глав в одной транзакции, dry-run откатывается, drift не
перезаписывается, повтор не дублирует данные. Старый intro publisher признаёт
только exact extended JS lesson, не произвольный prefix. Graph C-02 JS05←JS03,
JS06←HTML05 применён; порядок prerequisites нормализован под прежнюю API
сортировку mission_id. Python graph не изменён.

## Проверки и доказательства

Среда: Python3.14.5, Node24.14.1, Windows; новые packages exact/hash-locked.
Проверенный runtime: `f1affdc03678c332597fdf7eef0346e77c418c98`.
Последующая сдача меняет только документацию/evidence. Exact final delivery
HEAD/hosted CI фиксируются в текущих [checks PR46](https://github.com/artushbagratunyan/easy-learn/pull/46/checks)
и описании PR после завершения проверки этого HEAD; локальный PASS не заменяет CI.

| Проверка | Текущий фактический результат |
| --- | --- |
| Django full suite |117/117 PASS |
| Frontend full suite |83/83 PASS |
| Build |PASS:186 modules, main457.92kB/gzip139.36kB; JS preview отдельный lazy chunk139.48kB/gzip43.20kB |
| System checks / migration drift / pip check |PASS: no issues/no changes/no broken requirements |
| Production settings / legacy upgrade |PASS; HSTS domain policy DEFERRED, не реальная TLS проверка; disposable migration/content IDs preserved |
| npm audit |PASS:0 known vulnerabilities |
| Python PyPI/OSV |PASS:11 installed distributions,0 known advisories |
| Native semantic oracle |31 trusted references/alternatives,96 fresh Node-process scenarios PASS; ни одного learner submission или negative/fuzz execution |
| Client/server parity |1040 exact comparisons:1000 corpus +40 boundary cases |
| Full browser/security gate |PASS, exit0: Chrome159.0.8154.113, Firefox159.0, Edge159.0.4402.78; старые Wave2/21/30/31, pilot, HTML7, CSS7 и JS7; runtime22/29. Первый exit1 сохранён как failed run, не PASS |
| New JS browser phase |Все3 browsers PASS: по982 UI cases и10 theme/viewport checks, live01–07, HTML05 prerequisite, CSRF/Origin/413/version/forgery/retry/replay, query128/129/events16/17, zero external requests и escaped text |
| Old HTML/CSS gates |Все3 browsers PASS; HTML111 corpus cases; CSS768 UI inputs и210 geometry/theme checks на браузер;2568 server/client CSS parity comparisons |
| Source privacy |PASS: learner source sentinel отсутствует в disposable SQLite/server logs; пользовательские БД не использовались |
| Performance |93 attempts +93 fixture scenarios PASS: max12,497ms /6,059ms против500ms /50ms; CPU/OS и medians в evidence; benchmark обязателен в Backend CI |
| Hosted CI |Checkpoint e23d807 SUCCESS [run52512395174](https://github.com/artushbagratunyan/easy-learn/actions/runs/52512395174); итоговый exact delivery HEAD проверяется отдельно в PR46/checks, результат закрепляется в PR description |
| Human PC/physical devices/full a11y/pedagogy |NOT RUN, owner-deferred |

Границы40fixtures проверяют N/N+1 на фактическом preflight/compile/run/event
пути:8KiB source,1024tokens,depth12,1KiB comments,6digits,128Unicode scalars,
512nodes/ASTdepth12,16bindings,4functions/2params,32statements/array,abs integer1e6,
16stdout/2048output (включая имена переменных в IR)/1listener/16events/4calls. Отдельные execution tests дают ровно
4096steps и отказ на4097; scenario counter65536/65537, runtime call4/5 и
server fixture deadline50ms/50ms+epsilon проверены отдельно. Для пятой функции
ранний functions gate срабатывает раньше runtime calls5; это отражено в tests.
Независимый counter test не выдаётся за физический CPU quota или OS preemption.

`tools/check_js_parity.py` сравнивает reject class, метрики, scalar/array state,
stdout и event traces, включая deterministic mutations и parser stress chains.
`tools/check_js_native.mjs` исполняет исключительно developer-owned positive
fixtures в temp files, проверяет стандартный JS для тех же входов/выходов;
production learner source никогда не исполняется Node/VM/Django/trusted DOM.

## Воспроизведение

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py test --noinput
..\.venv\Scripts\python.exe manage.py check
..\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
cd ..\frontend
npm ci
npm test
npm run build
npm audit --audit-level=low
cd ..
.\.venv\Scripts\python.exe tools/check_js_parity.py
node tools/check_js_native.mjs
.\.venv\Scripts\python.exe tools/run_security_gate.py --final-sprint --pilot --html-island --css-kingdom --javascript-city
```

Runner создаёт новую SQLite и собственные серверы, не использует и не reseed
пользовательские базы. Targeted `--javascript-only` ускоряет проверку новой
стадии в отдельной БД, **не заменяет полный финальный gate**. Перед новой
стадией очищаются только rate windows owned disposable DB; guest/Attempt/
Completion сохраняются, production limits не меняются.

Локальные ignored logs: `.wave30-qa/final05b-django-final.log`,
`final05b-frontend-final.log`, `final05b-build-final.log`,
`final05b-js-targeted.log`, `final05b-security-gate.log`; browser JSON/screenshots
в `.wave30-qa/final05/`. Свежая компактная [tracked evidence](evidence/final05b-results.json)
содержит результаты финального полного прогона и benchmark, отдельно от05-A.

Блокеры Firefox/Edge устранены в test environment без системных изменений:
PLAYWRIGHT_BROWSERS_PATH указывает на совместимый Firefox1572/159.0 в workspace;
Edge159 запускается headless с временным профилем вне файловой песочницы tools.
Existing browser profiles/settings/Firewall не менялись. Это автоматические
браузерные проверки, не физическая/ручная приёмка.

## Риски и следующий этап

[Scoped security review](../security/final-05-javascript-implementation-review.md)
описывает действительные capabilities/ограничения. J-A — учебная модель, а не
универсальный JS/DOM playground. Unsupported JS маркируется отдельно от syntax.
Независимое security/pedagogy/full a11y, физические устройства и production
TLS/ACL/backup/restore/scheduler/load/shared rate limiting остаются отдельными
gates. Public rubrics/reference не anti-cheat. Исторические artwork/licenses/
ownership и старый прогресс сохранены. PR44/45/main/dev не изменяются.

FINAL-06 **не начат**. Следующая задача — только отдельное проектирование
Python02–07 по утверждённому плану, после отдельного задания владельца.
Merge, deployment и Release не выполнялись и не разрешаются этим отчётом.

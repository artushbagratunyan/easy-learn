# FINAL-06 — тестовые спецификации и порядок реализации

Статус29.12.2026: **план на утверждение**, runtime Python02–07 отсутствует.
Текущий checkpoint: [контракт22](22-python-universe-contract.md) и
[P-A threat model](../security/final-06-python-threat-model.md).

## До approval (FINAL-06-PRE/A)

1. GitHub exact PR44/45/46 heads/chain и hosted jobs PR46, чистый checkout,
   новая ветка feature/final-sprint-06 от1f1236d. Исходные refs не менять.
2. Независимое ревью J-A AST preflight/typed semantics/scopes/virtual events,
   rubrics/Attempt API/atomic publisher и evidence. Локальные подтверждённые
   дефекты исправить только здесь; regressions воспроизвести без Python runtime.
3. Полные22/P-A/эти specs; C-02 prerequisites и Python01 preserved boundary.
4. Django/frontend/build/check/drift/pip/audits/native/parity/benchmark/security
   regressions на одноразовых базах. Результаты раздельно PASS/FAIL/BLOCKED.
5. Логические commits, Draft PR в feature/final-sprint-05, final exact HEAD CI.
6. Представить владельцу проверяемый пакет, остановить реализацию до явного
   «утверждаю P-A и контракты22» с идентификатором версии/commit.

## После явного approval (FINAL-06B)

1. Записать approval evidence и approved SHA без заднего датирования.
2. Проверить exact Lezer tarball/транзитивные packages/strict errors/licenses/
   integrity, независимость и supported syntax; не менять grammar/rubrics молча.
3. Создать content JSONs02–07 из22 и trusted positive fixtures. Отдельные
   тесты полноты пакетов/version/constraints/theory/hints/reference/alternatives.
4. Server bounded preflight/AST validator/typed values/evaluator/fuel/heap;
   отдельные rubric validators, без host execution, scoped registrations.
5. Independent client model/CST adapter и Run UI; reuse MissionPage/Attempt API.
   Source/input generation/reset, обе темы, keyboard, responsive/reduced motion.
6. Atomic publisher all-six, exact Python01 baseline, explicit graph05←02+04,
   old publishers acknowledge only exact extended lesson. Никаких DB migrations,
   если текущая схема достаточна; реальную необходимость вынести отдельно.
7. Полный gate ниже и документы24/матрица/evidence. Новые миссии не объявлять
   реализованными до успешной публикации в одноразовой БД.

## Матрица проверок P-A (все пока NOT RUN)

| Группа | Конкретный acceptance |
| --- | --- |
| Content/rubrics | Все6 эталонов/альтернатив проходят, все6 starters и каждая отрицательная мутация22 отклоняются; exact criterion. Hardcode/dead branch/operator-presence-only bypass отрицателен. |
| Preflight boundaries | N/N+1 bytes/scalars/lines/line-width/tokens/comments/identifier/nesting/indent/operators/unary/elif; Unicode4byte, CRLF, final newline, strings/comments со скобками. Parser spy доказывает no invocation после reject. |
| AST | Nodes512/513,depth16/17,statements64/65,bindings per scope16/17 и total64/65,functions4/5 и07 2/3,arity3/4. При masking ранним лимитом отдельно unit-counter и reachable end-to-end cases; не выдавать только unit за full-path. |
| Values | Int±1000000 и следующий;7digit magnitude rejection; strings128/129scalars и512/513bytes;list/dict/range32/33;duplicate keys, nested values, bool vs int, no float, projected multiply, floor division/mod обоих знаков, zero. |
| Heap/results | Objects64/65,slots2048/2049,live scalar bytes65536/65537,logical memory262144/+1,stdout16/17,result4096/4097,wire8192/8193,trace64/65 snapshots и65536/+1 bytes; alias/accounting/release and partial failure rollback. |
| Loops/fuel | range(stop),range(start,stop),range(start,stop,step): empty,positive,negative,step0;for0/1/32,depth2/3,1024/1025 total entries через helper/loops,8192/8193 steps,131072/+1 attempt; malicious counter reset;return из nested for. |
| Functions/scopes | Calls4/5;direct/mutual/dead-branch recursion;3params;locals видны across if/for,assigned-local-before-read error вместо global fallback;def order,no hoisting;fresh frame/None return;alias mutation checked;globals non-writable. |
| Differential | Deterministic seed/versioned corpus из contracts+alternatives+negative/adversarial+mutations+N boundaries; exact status/stdout/typed state/return/write trace/fuel/order. Оба parser+evaluator запускаются независимо. Количество сообщается только после реального run, не заранее придуманный PASS. |
| Native oracle | Только reviewed положительные developer fixtures и semantic fixtures с fixed manifest; обычные Python функции в test-only module, без dynamic eval/exec/compile/submission reads. Сравнить type,stdout,return,input preservation,loop/scope/alias semantics. Не исполнять fuzz/negative/student source. |
| Performance/memory | Pin OS/CPU/Python/Node/parser versions. 3+ repetitions,warm/cold,p50/p95/max;parse+fixture50ms/full attempt500ms,Python allocation delta8MiB/client16MiB. Peak/max-size/negative/preflight-reject cases; no time-limit inflation. No promise of physical low-end-device latency. |
| Publisher | New DB:seed→wave31→intro→HTML→CSS→JS→Python dry-run→publish. Runtime HTML7/CSS7/JS7/Python7/final0=28/29. Repeat Python and **all prior publishers**, no duplicate PK/version/prereq/Completion/replay changes. Missing final validator/invalid contract/drift/missing prereq cause total rollback, dry-run snapshot identical. |
| Guest/API | Real guest session,unlock02→03;04 depends only01;05 requires02+04;06 only04;07 all02–06. Cross-owner,CSRF,foreign/missing Origin,expired session/rate/body/source/version/unknown proof fields. Reload/progress,exact uncertain retry/key-body409,replay/expiry. Python01 old completed guest retains PK/version/Completion/replay. |
| Browser | Chrome/Firefox/Edge versions and explicit PASS/BLOCKED per stage. All28 learn/check/reload cycles, hints/starters/errors, source/input/reset stale result, Unicode/key handling, no network/HTML/host escape, no source in server logs/SQLite. Reuse full inherited HTML/CSS/JS gate. |
| Accessibility | Keyboard-only editor→Run→fixture→check,labels/live feedback/focus;light/dark,320/375/768/1440px,keyboard-height simulation,zoom200%,reduced motion. Headless evidence отделено от ручной ПК/физической Android и beginner pedagogy review. |

Границы измеряются там, где они установлены: scanner/AST/heap/evaluator/serializer,
а не общей функцией `bound(N+1)` вместо достижимой программы. Если один лимит
делает другой N недостижимым, это требует уточнения архитектуры **до** integration,
а не фиктивного end-to-end PASS. Scenario fixture count16 и byte ограничения
могут проверяться trusted harness; production не принимает произвольные fixtures.

## Финальная сдача06D (после06B/C)

Implementation report, readiness matrix28/29,remaining risks и только план
FINAL-07. CI run должен иметь exact final commit SHA и все3 успешных jobs;
успешный предыдущий SHA не закрывает gate. Browser skips не объявлять PASS.
Draft PR сохраняется Draft; нет merge main/dev,изменений44–46,accounts,
gamification,deployment,Release или начала FINAL-07.

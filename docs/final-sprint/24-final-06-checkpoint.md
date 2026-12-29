# FINAL-06-PRE/A — сдача архитектурной контрольной точки

29.12.2026. [Draft PR47](https://github.com/artushbagratunyan/easy-learn/pull/47),
feature/final-sprint-06 → feature/final-sprint-05, от live-verified
`1f1236d23a7b2aa83aefd02a327884f8b58b21db`. Исходные PR44–46/main/dev сохранены.

**Подготовлено:** [независимое ревью21](21-final-06-independent-review.md),
[полные контракты22](22-python-universe-contract.md),
[P-A threat model](../security/final-06-python-threat-model.md),
[test/implementation specs23](23-final-06-validation-plan.md).
Исправлен подтверждённый пропуск base branch в CI trigger. Обновлены текущие
статусы README/TASK/ARCHITECTURE/SECURITY/матрицы/roadmap с сохранением истории.

**Python02–07 НЕ реализованы.** Нет нового Python evaluator,AST adapter,
validators,registry/capabilities/graph changes,publisher или dependency integration.
Git diff backend/frontend/tools относительно HEAD46 пустой. Python01/v1 и
существующий progress path byte-for-byte сохранены. Исследовательские parser
пакеты устанавливались только в ignored isolated directory без lifecycle scripts.

## Реальная готовность

| Мир | Runtime | Новые контракты06A |
| --- | --- | --- |
| HTML | 7/7 | прежние |
| CSS | 7/7 | прежние |
| JavaScript | 7/7 | прежние |
| Python | 1/7 | 02–07/v1 PROPOSED, ждут approval |
| Финальная | 0/1 | FINAL-07 не начат |
| Всего | **22/29 —75,9%** | цель после06B **28/29 —96,6%**, сейчас не достигнута |

## Проверки текущего этапа

Среда: Windows11,Python3.14.5,Node24.14.1,Playwright1.65.1;зависимости приложения
не менялись. Каждая тестовая публикация использует owned disposable SQLite;
рабочие learner DB/records не читаются и не изменяются.

| Проверка | Фактический результат |
| --- | --- |
| Django full suite | PASS117/117,29.577s |
| Frontend full suite | PASS83/83 |
| Production build | PASS186modules;main457.92kB/gzip139.36kB,JS lazy139.48kB/gzip43.20kB |
| Django check / migration drift / pip check | PASS,no issues/no changes/no broken requirements |
| Production settings / legacy upgrade | PASS;HSTS domain policy DEFERRED,не real TLS evidence;disposable IDs preserved |
| CSS differential | PASS768golden+1800mutations=2568 exact IR comparisons |
| JS differential | PASS1040 exact independent comparisons,standalone grading max17.26ms |
| JS native oracle | PASS31trusted references/alternatives,96fresh-process scenarios |
| JS performance | PASS93attempts/93fixtures,max9.786ms/5.262ms,targets500ms/50ms |
| npm / Python audits | PASS0known advisories после разрешённого network retry;первые sandbox DNS failures не PASS |
| Contract syntax/links | PASS6sections,16starter/reference/alternative Python blocks parsed **без исполнения**,local links checked |
| Parser-only research | PASS4tarball integrity/MIT/no install hooks;isolated audit0;strict16positive syntax blocks/3malformed rejects;не runtime/conformance proof |
| Full final browser/security gate | PASS,exit0:Chrome159.0.8154.113/Firefox159.0/Edge159.0.4402.78;15fresh browser-stage reports;HTML111cases,CSS768UI/210geometry,JS982UI/10theme-viewport checks на каждый браузер;source privacy PASS |
| Hosted CI final delivery HEAD | Exact delivery SHA/run/jobs закрепляются в описании [PR47](https://github.com/artushbagratunyan/easy-learn/pull/47) после завершения CI. Проверять последний SHA;промежуточный SUCCESS не считается финальным подтверждением |
| Manual PC / physical Android / full a11y/pedagogy | NOT RUN,не подменены headless проверкой |

Первые попытки:default sandbox Chromium executable отсутствовал → exit1;
явный cached Chromium151 → exit0,но Firefox/Edge BLOCKED. Этот результат не
объявляется all-engine PASS. Повторный полный прогон с разрешённым headless
запуском вне filesystem sandbox использует установленные Chrome159.0.8154.113,
Firefox159.0 и Edge159.0.4402.78,только временные профили/одноразовую БД.
Системные профили/настройки браузеров,Firewall и product protections не меняются.

Ignored reproducible logs: `.wave30-qa/final06-{django,frontend,build,js-parity,css-parity}.log`,
`final06-security-gate.log` (missing executable),`final06-security-gate-paths.log`
(Chromium151/optional engines blocked),`final06-security-gate-final.log`.
Tracked package evidence: [final06-parser-research.json](evidence/final06-parser-research.json).
Текущий полный прогон: [final06a-results.json](evidence/final06a-results.json),
с actual versions/stages/counts,log SHA256,началом прогона и проверкой freshness
каждого report. Старые05B artifacts не переносились как текущий PASS.

Команды Django/frontend/build/parity/native и полного gate воспроизводятся по
[report20](20-javascript-city-implementation.md#воспроизведение) в этой ветке;
для network audits нужны registry/PyPI/OSV,для полного локального gate —
установленные совместимые browsers и разрешённый headless запуск. Source,
сырой parser AST и learner records в tracked evidence не копируются.

## Решение, необходимое для06B

По **§5 задания владельца**,после контрактов/threat model требуется явное
утверждение,а новый Python runtime до этого запрещён. Предмет approval:
**P-A + точные контракты22 + лимиты и граф C-02**,включая Python05←02+04.
Lezer1.1.19 с исследованными транзитивными версиями — выбранный кандидат;
full conformance/resource proof остаётся обязательным gate до integration.
Молчание/истёкшее время/зелёные tests/цель96,6% не approval.

## Остаточные риски и следующий шаг

- Реальный Python evaluator,независимый client model,полный conformance/fuel/
  heap/limit/differential/native corpus и28/29publication ещё отсутствуют.
- Logical memory quotas и measured host allocation/time targets предложены,
  не доказаны реализацией и не являются OS isolation произвольного Python.
- Parser research узкий;advisory audit — snapshot,не гарантия отсутствия ошибок.
- Physical devices,beginner clarity/full a11y и infrastructure TLS/ACL/backup/
  restore/scheduler/shared limiter/load evidence остаются отдельными gates.

После approval выполнить06B→06C→06D строго по23. [План FINAL-07](03-release-roadmap.md)
ограничен будущим контрактом итоговой миссии,четырьмя рубриками и новым
checkpoint;реализация07 не начата. Draft PR не merge;deployment/Release,
accounts/gamification и изменения исходных веток не выполняются.

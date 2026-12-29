> Исторический снимок на e4cc25c (FINAL-07A). Ссылки внутри исходного текста относятся к прежнему расположению файла. Актуальные статусы находятся в основных документах и report35.

# Матрица готовности 29 миссий

**Текущий этап — FINAL-07A: контракт подготовлен, ожидает утверждения владельца.**
База FINAL-06B `1f71d374165704b07d2e8ca457bfd1fe0fe21ba1`: hosted
[CI52574360437](https://github.com/artushbagratunyan/easy-learn/actions/runs/52574360437)
SUCCESS3/3. HTML/CSS/JavaScript/Python — по7/7; runtime **28/29**;
final-01 — **0/1 runtime**, документный proposal готов.
[Контракт FINAL-07A](33-final-07a-contract.md) ·
[База, цепочка PR и проверки](34-final-07a-checkpoint.md).
FINAL-07B не начат; новые validators/публикация/БД не менялись.
Manual/physical QA07 NOT RUN. Merge/deployment/Release не выполняются.

Все нижеследующие статусы прошлых этапов — исторические снимки;
при расхождениях текущий статус выше и checkpoint34 имеют приоритет.


**FINAL-06B: реализация завершена; окончательная автоматизированная приёмка требует зелёного CI на последнем HEAD PR47.**
Нормальная atomic publication в одноразовых БД подтверждает HTML7/CSS7/JavaScript7/Python7 и runtime28/29.
136Django,93frontend,312parser,1200differential,79native fixtures; все40quota evidence включены в CI.
[Итоговый отчёт](32-final-06b-completion.md) · [Утверждённое правило избыточных квот](31-final-06b-quota-rule-approval.md).
Рабочие БД не менялись. Manual/physical QA **NOT RUN**; merge/deployment/Release/FINAL-07 не выполняются.
Точный итог hosted CI — в [PR47](https://github.com/artushbagratunyan/easy-learn/pull/47); прежний зелёный SHA не считается финальным.

Ниже сохранены исторические контрольные точки, заменённые текущим статусом.

**FINAL-06-PRE/A — текущая контрольная точка:** runtime **22/29**, Python **1/7**.
Шесть полных [контрактов22](22-python-universe-contract.md) и
[P-A](../security/final-06-python-threat-model.md) — **PROPOSED**, не approval
и не runtime. Дᴾ — готовый документный proposal; Ч(spec) — тестовый план,
не выполненные Python validator tests. [Сдача24](24-final-06-checkpoint.md).

**FINAL-05B — текущий срез:** approved J-A реализован. После atomic publication
HTML7/CSS7/JS7/Python1, runtime **22/29 —75,9%**. [Report20](20-javascript-city-implementation.md)
фиксирует фактические gates/CI/ограничения. Физическая приёмка NOT RUN.
Следующие абзацы05-A/04 — история, а не текущие blockers начала реализации.

**FINAL-05A:** runtime **16/29**, JS **1/7**. Для JS02–07 полный
[proposal17](17-javascript-city-contract.md) и
[threat model](../security/final-05-javascript-threat-model.md), ожидают
архитектурного/content approval; validators/preview/runtime отсутствуют.
Дᴾ ниже означает готовую спецификацию proposal, не утверждение или реализацию.
[Проверки и ограничения](18-final-05-delivery.md).

**FINAL-04B:** CSS7/7, HTML7/7, runtime16/29 после явной публикации.
Шесть новых CSS v1 реализованы по APPROVED пакету HEAD16aa445.
[Актуальный report/evidence](13-css-kingdom-implementation.md).
Ручная QA NOT RUN (owner-deferred); следующие абзацы04A/03 — история.

Исторический снимок FINAL-04A (заменён FINAL-04B выше): [полные проекты CSS-02–07 и одно утверждение](11-css-kingdom-contract.md)
подготовлены, но **не утверждены и не реализованы**. **Дᴾ** — полный proposal
в документах/JSON, **Ч(spec)** — есть test specifications, не выполненные новые
validator tests. Эти отметки не добавляют runtime: по-прежнему **10/29**, CSS 1/7.

Обновление FINAL-03: HTML-04–07 реализованы по утверждённым контрактам;
после явной публикации runtime **10/29**, HTML Island **7/7**.
Ручная PC/physical Android приёмка текущей фазы — **NOT RUN (owner-deferred)**.
Историческая основа — FINAL-01; deferred не означает PASS.
Runtime означает доступность в **одноразовой проверочной базе после команд
публикации**, не состояние неизвестного staging/production.

Обозначения: **Д** — присутствует; **Ч** — частично/черновик;
**П** — только строка реестра/концепция; **—** — отсутствует.
«Спец.» означает полный контракт, а не наличие ID. «Эталон» — конкретный
ответ в спецификации или тестах, не отдельный API-ответ.
«Тесты» — миссионные positive/negative проверки; общая проверка реестра не считается.

| ID | Спец. | Теория | Старт | Подсказки | Критерии | Эталон | Validator | Runtime | Тесты | Готовность к публикации |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| html-01 | Д | Д | Д | Д | Д | Д | Д | Д v2 | Д | Технически готова; независимая приёмка открыта |
| html-02 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Технически готова; независимая приёмка открыта |
| html-03 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Технически готова; независимая приёмка открыта |
| html-04 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована; ручная приёмка NOT RUN (owner-deferred) |
| html-05 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Явно утверждена, реализована; ручная приёмка NOT RUN (owner-deferred) |
| html-06 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Явно утверждена, реализована; ручная приёмка NOT RUN (owner-deferred) |
| html-07 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Явно утверждена, реализована; document profile; ручная приёмка NOT RUN (owner-deferred) |
| css-01 | Д* | Д | Д | Д | Д | Д | Д | Д v1 | Д | Вводная цель утверждена C-01; PC/Android owner PASS, полный трек не реализован |
| css-02 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| css-03 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| css-04 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| css-05 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| css-06 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| css-07 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | Реализована по APPROVED контракту; manual NOT RUN (owner-deferred), см. report13 |
| javascript-01 | Д* | Д | Д | Д | Д | Д | Д | Д v1 | Д | Вводная цель утверждена C-01; DOM/events перенесены в будущие 06/07 |
| javascript-02 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED J-A, implemented; physical QA NOT RUN |
| javascript-03 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED J-A, implemented; physical QA NOT RUN |
| javascript-04 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED J-A, implemented; physical QA NOT RUN |
| javascript-05 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED J-A, implemented; physical QA NOT RUN |
| javascript-06 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED virtual DOM/events, implemented; physical QA NOT RUN |
| javascript-07 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED virtual DOM/events, implemented; physical QA NOT RUN |
| python-01 | Д* | Д | Д | Д | Д | Д | Д | Д v1 | Д | Вводная цель утверждена C-01; вычисления перенесены в будущую 02 |
| python-02 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| python-03 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| python-04 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| python-05 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| python-06 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| python-07 | Д | Д | Д | Д | Д | Д | Д | Д v1 | Д | APPROVED P-A; report32; manual NOT RUN; exact-HEAD CI mandatory |
| final-01 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | FINAL-07A PROPOSED: контракт33 и документный bundle; четыре мира готовы, ожидается approval перед07B |

## Источники и различия версий

Актуальная реализация и evidence: [FINAL-03](10-html-island-implementation.md).
Полные утверждённые тексты/эталоны 05–07: [пакет владельца](../learning/final-03/html-05-07-approval.md).
Строки ниже описывают исторический срез FINAL-02, а не текущую реализацию HTML-04.

FINAL-02 Final Review, 28.12.2026: **Дᴬ** — утверждённый контракт C-03,
не реализованная runtime-миссия.
[HTML-04 specification](07-html-04-specification.md) содержит точные src/href/alt,
эталон, рубрику, threat model и тестовые примеры. Примеры не являются выполненными
validator tests. [Контракт всех 29](06-content-contract.md) утверждён C-01/C-02;
граф в коде и текущие validators/версии не менялись. Runtime по-прежнему 6/29.

- [Реестр 29 ID](../learning/wave-0-content.md): цели и граф зависимостей,
  историческое авторство Hayk; не 29 учебных payload.
- [HTML Learning Reset](../learning/html-island-wave-3.md): новый порядок 01–07.
  Для 04 точные asset/alt теперь утверждены в C-03; 05/06 содержат ожидаемую
  структуру, но не отдельный полный эталон. 07 прямо оставляет тексты/assets на утверждение.
- [HTML-01 v2 JSON](../learning/html-01-v2.json) и [02/03 JSON/рубрики](../learning/wave-3.1/README.md)
  задают действующие тексты; `html_check.py`, `validators.py`, `test_learning_reset.py`,
  `test_progress.py` и live gates подтверждают техническую реализацию.
- **Д*** для вводных CSS/JS/Python: конкретные mission/lesson payload находятся в
  `frontend/src/features/learning/fixtures/intro-missions.json`, эталоны — в
  `backend/apps/learning/test_intro_missions.py` и presentation/live tests;
  validator — `intro_checks.py`. Имя директории fixtures не означает mock runtime:
  команда публикации создаёт серверный каталог, попытки действительно сохраняются.
- CSS-01 теперь «Цвет портала», вместо прежнего подключения CSS/цвета флага;
  JS-01 — console.log вместо DOM/click; Python-01 — строка print без вычислений.
  Это работающие **узкие вводные** задания, а не выполнение старых широких целей.
  COUnT утвердил вводные цели и новую последовательность в C-01/C-02 28.12.2026.
  Это не реализация отсутствующих миссий и не автоматический перенос Completion.

Исторический итог FINAL-02: **29 ID, 6 runtime, 23 отсутствуют в runtime**. Из 23: четыре HTML имеют
расширенные спецификации, 18 CSS/JS/Python — только план, final-01 — концепция.
PC (Windows 11 / Firefox) и физический Android (POCO X6 Pro / HyperOS 3 / Firefox)
получили owner-reported PASS по шести миссиям. Точные версии браузеров/Android
не предоставлены; независимый новичок и полный release/a11y review не заявляются.

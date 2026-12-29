# Матрица готовности 29 миссий

**Текущий блокер приёмки:** [математически недостижимые независимые N+1](30-final-06b-redundant-quota-blocker.md)
для string_bytes512 при128scalars и attempt fuel131072 при16×8192.
Требуется уточнение owner acceptance rule; лимиты/контракты не изменены.
Публикация остаётся закрытой; FINAL-06B не завершён.

**Текущий статус FINAL-06B: кандидат реализован, приёмка НЕ завершена.**
Контракты/P-A утверждены владельцем. [CI housekeeping28](28-final-06b-ci-housekeeping.md). [Продолжение27](27-final-06b-timed-continuation.md). [Результаты и оставшиеся gates](26-final-06b-implementation.md).
Runtime по умолчанию **22/29**, Python **1/7**; новые02–07 закрыты до полной приёмки.
PASS:129 Django,91 frontend,1200 differential,310 parser,79 trusted native fixtures; Chrome/Firefox/Edge candidate gates.
Native oracle и headless Python UI/API в трёх браузерах PASS. Полные resource/security acceptance и все N/N+1 — INCOMPLETE; manual QA NOT RUN.
Следующие записи FINAL-06A/PRE — исторические и заменены этим статусом.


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
| python-02 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| python-03 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| python-04 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| python-05 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| python-06 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| python-07 | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | Дᴾ | — | — | Ч(spec) | Approval22/P-A required; runtime absent |
| final-01 | П | — | — | — | — | — | — | — | — | BLOCKED: утверждённый контракт и четыре завершающих миссии |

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

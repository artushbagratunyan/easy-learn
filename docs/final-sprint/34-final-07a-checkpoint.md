# FINAL-07A — подготовка и проверяемая сдача

> Исторический снимок до FINAL-07B. Актуальный статус29/29, gates и последовательный план интеграции находятся в [report35](35-final-07b-completion.md); нижние прежние статусы сохранены как история.

Статус: **контракт PROPOSED, реализация ожидает владельца**.
Рабочий checkout: `Documents/ChatGPT/easy-learn/final-sprint`.
Отдельная ветка `feature/final-sprint-07` создана непосредственно от
`1f71d374165704b07d2e8ca457bfd1fe0fe21ba1`; основание — явное задание FINAL-07,
которое выбирает подтверждённый FINAL-06B вместо общего правила AGENTS о dev.
Runtime-код, рабочие БД, зависимости и ветки предыдущих PR не меняются.

## Подтверждённая база

Live GitHub metadata: PR47 открыт Draft, base=`feature/final-sprint-05`,
head=`feature/final-sprint-06`, exact SHA=`1f71d374165704b07d2e8ca457bfd1fe0fe21ba1`.
[Hosted run52574360437](https://github.com/artushbagratunyan/easy-learn/actions/runs/52574360437)
на этом SHA завершён SUCCESS: Backend, Frontend, Chromium security and Wave2.1
regression — 3/3. Это проверка существующей базы, не CI будущей реализации07B.
`git fetch origin` выполнен; локальные tracking refs согласованы с GitHub.

| Открытый Draft PR | Head | Base | Подтверждённый HEAD |
| --- | --- | --- | --- |
| [44](https://github.com/artushbagratunyan/easy-learn/pull/44) CSS | feature/final-sprint-04 | dev | 2c32a707583d71b8571017667ea7323f56681195 |
| [45](https://github.com/artushbagratunyan/easy-learn/pull/45) remediation | feature/independent-remediation | feature/final-sprint-04 | 7a769fd29aade29f528a90c93f482d32424a2eb1 |
| [46](https://github.com/artushbagratunyan/easy-learn/pull/46) JS | feature/final-sprint-05 | feature/independent-remediation | 1f1236d23a7b2aa83aefd02a327884f8b58b21db |
| [47](https://github.com/artushbagratunyan/easy-learn/pull/47) Python | feature/final-sprint-06 | feature/final-sprint-05 | 1f71d374165704b07d2e8ca457bfd1fe0fe21ba1 |

Новый FINAL-07 Draft PR должен иметь base=`feature/final-sprint-06`, а не dev:
так его diff содержит только07. Предыдущие PR не редактируются.
План после отдельного разрешения:44→dev, затем45→dev,46→dev,47→dev,07→dev;
при последовательном продвижении баз — заново проверять diff/HEAD/CI и явно
перенаправлять следующий PR на dev, сохраняя авторские коммиты. Затем отдельная
авторизованная promotion dev→main. Сейчас ни один merge не выполняется.

## Состояние и проверки этой фазы

| Область | Текущий результат |
| --- | --- |
| HTML/CSS/JavaScript/Python | По7/7, базовая техническая приёмка FINAL-06B подтверждена CI |
| Runtime | 28/29; новая публикация в07A NOT RUN |
| final-01 | 0/1 runtime; [полный контракт33](33-final-07a-contract.md) и документный starter/reference bundle готовы как PROPOSED |
| Исходная концепция/граф/API | Прочитаны TASK/ARCHITECTURE/README, wave-0-content, approved content contract06, матрица02, registry, publication, validators, Attempt/progress, client schemas и MissionPage |
| Обнаруженные точки адаптации07B | submit_attempt отклоняет lesson=null; world_progress и frontend schema предполагают track; карта содержит только4 мира |
| Архитектурный блокер | Не обнаружен для предложенной сборки из bounded частей; свободный общий learner DOM в этот контракт не входит |
| Document checks | JSON parse; четыре starter/reference точно совпадают с исходными пакетами; SHA256 provenance; бюджеты starter/reference envelope и HTTP body; локальные ссылки; diff whitespace; ancestor checks |
| Runtime regression/build/browser07 | NOT RUN: runtime не менялся; полный gate предназначен для07B |
| Manual/physical QA07 | NOT RUN; headless прежних фаз это не заменяет |
| Рабочие learner DB | Не читались/не изменялись |
| Merge/deployment/Release | NOT RUN, не разрешены |

Document checks PASS: все4 starter/reference совпали с каноническими
источниками и SHA256. Compact JSON starter: code805bytes/body906bytes;
reference: code1838bytes/body1989bytes (UTF-8); оба укладываются в прежние
32768/65536. Проверены18локальных ссылок в новых документах/текущих
статусах и ancestry04→remediation→05→06→07. `git diff --check` PASS.
Это проверка документного пакета, не новый runtime/validator gate.

Исторические отчёты сохранены. Верхние текущие статусы основных документов
и матрицы согласованы с этой фазой; нижние снимки прошлых этапов — история.
Финальная унификация runbook/ограничений и фактический29/29 отчёт относятся
к07B после approval, не подменяются этим проектным документом.

**Следующее действие:** дождаться явного утверждения
[контракта33](33-final-07a-contract.md). Обязательная остановка между07A/07B
задана пользователем в разделе3 FINAL-07; дополнительная повторная приёмка
предыдущих утверждённых языковых контрактов не запрашивается.

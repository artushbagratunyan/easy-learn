# Easy Learn

Учебный путь для новичков: четыре мира HTML/CSS/JavaScript/Python по семь
миссий и общий «Единый путеводитель экспедиции». React/Vite JavaScript,
Django/DRF, SQLite. Полный набор находится в `feature/final-sprint-07`,
[Draft PR48](https://github.com/artushbagratunyan/easy-learn/pull/48)
с базой `feature/final-sprint-06`; main/dev ещё не содержат эту цепочку.

Реализованы HTML7/7, CSS7/7, JavaScript7/7, Python7/7 и final-01/v1: **runtime29/29 после явной публикации в одноразовой БД**. Обязательная автоматизированная приёмка FINAL-07B завершена. Точный окончательный SHA, run и SUCCESS3/3 hosted CI закрепляются в report35/PR48; прежний зелёный SHA не подменяет финальный.

Финал открывается после всех28миссий. Он объединяет четыре редактора и четыре
независимых безопасных preview. Сервер проверяет все четыре исходника одним
Attempt и сохраняет один Completion. Старый прогресс сохраняется; новый runtime,
общий исполняемый learner DOM, аккаунты и награды не добавлены.

- [Локальный запуск и точные команды проверки](docs/final-sprint/36-final-07-local-runbook.md).
- [Подробный технический отчёт, ограничения, ручные gates и план интеграции](docs/final-sprint/35-final-07b-completion.md).
- [Архитектура](ARCHITECTURE.md), [текущие задачи](TASK.md), [матрица29миссий](docs/final-sprint/02-mission-readiness-matrix.md).
- [Утверждённый FINAL-07 контракт](docs/final-sprint/33-final-07a-contract.md), [security review](docs/security/final-07-implementation-review.md), [правила безопасности](SECURITY.md).

Быстрый старт: Python3.14/Node24; установить hash-locked backend dependencies
и `npm ci --prefix frontend`, выбрать отдельную локальную DB, выполнить migrate
и последовательно publishers из runbook, запустить Django8000/Vite5173.
Рабочие DB не заменять. Тесты Django выполнять из backend; browser gates
создают собственные одноразовые DB и занимают8000/5174/5175.

Ограничения: bounded учебные языковые профили; preview не присуждает зачёт.
Гостевой прогресс server-owned, idle30/max90дней. Черновики кода после reload
не сохраняются. Нет автоматического переноса cookie/progress между устройствами.
Manual/physical QA, независимые a11y/pedagogy/security проверки отдельно открыты;
headless evidence не доказывает физическую приёмку. Хостинг, домен, PostgreSQL
и production-инфраструктура отложены владельцем до отдельного аудита.
Merge, Release и deployment не выполнялись и требуют отдельного утверждения.

Авторство сохранено: Hayk — исторические registry/content/UX, Artush — Django/API
и вклад в проект, COUnT — руководство/интеграция/frontend/security и новый контент
с Wave3.1. Коммиты, artwork, лицензии и отчёты не переписываются.
[Исторический README на FINAL-07A](docs/history/final-07a/README.md),
[TASK](docs/history/final-07a/TASK.md) и
[ARCHITECTURE](docs/history/final-07a/ARCHITECTURE.md) сохранены целиком;
их прежние статусы не являются текущими. Это внутренний MVP, не публичный Release.

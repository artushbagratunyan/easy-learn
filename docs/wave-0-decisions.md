# Wave 0 — решения и журнал согласования

29.11.2026, подготовлено COUnT. Это журнал фактов и предлагаемых решений,
не имитация согласования участников.

## Подтверждено исходным заданием и последующим уточнением

- Стек React/Vite/JavaScript + Django/DRF + SQLite сохраняется.
- 29 миссий: 7/7/7/7 + final-01. Первые три — html-01, html-02, html-03
  из материала Hayk; первую миссию оформляем по его спецификации.
- Wave 0 не включает редактор, preview, validator, runner, каталог/API,
  аккаунты, прогресс и рейтинг. Main merge — интеграционный milestone,
  не публичный релиз. Wave 1 не начинается в этой работе.
- Original commits сохраняются; PR и merge commits, без squash/rebase/amend,
  force push и удаления веток участников.
- Branch Protection необязательна для Wave 0 по уточнению пользователя.
  Текущие участники доверенные, соблюдаем документированный Git workflow.
  Дополнительные административные права не запрашиваются.
- Физические iPhone BLOCKED и Android PENDING допускаются как открытые
  ограничения, без ложных PASS и новых назначений Artush/Hayk в Wave 0.

## Конкретный пакет для подтверждения перед main

1. [API 0.1](api-contract.md): Track/Lesson/Challenge, стабильные mission IDs,
   отдельная final-01 без пятого мира, явный список публичных полей,
   единые `/api/challenges/{id}/` и `/check/`, гостевая проверка без прогресса,
   CSRF для всех check POST, 32 KiB code / 64 KiB body, предложенный rate limit.
2. [html-01](learning/wave-0-content.md): точная структура и тексты,
   нормализация пробелов, разрешённые элементы/атрибуты, отклонение ошибок
   HTML5-парсера, структурный анализ без исполнения. Кандидат html5lib;
   совместимость/версия и тестовые примеры проверяются до реализации Wave 2.
3. Названия/учебная последовательность Hayk сохраняются как образовательный
   план, а не буквальная копия Figma. final-01 остаётся предварительной
   концепцией; детальная спецификация в Wave 0 не утверждается.

**Статус пакета: APPROVED by COUnT, 29.11.2026.** Пользователь явно подтвердил
в чате: «Подтверждаю пакет от имени COUnT; после успешных проверок выполнить
merge в main». Это подтверждение пакета спецификаций, не готовности функций.
Artush и Hayk предоставили исходные предложения; отдельное одобрение ими
редакции 0.1 не заявляется. Вопрос перед merge был задан согласно исходному
заданию; решение принято уполномоченным COUnT. Технический gate сохраняется.

Гостевой пилот и русский язык объяснений уже допустимы по TASK. Выбор редактора,
guest progress, Python runtime, SQLite/PostgreSQL и детали final-01 остаются
решениями будущих волн и не блокируют документированный каркас Wave 0.

## English summary

The user authorized the stack, 7/7/7/7 plus one final mission, merge-commit
integration and no Wave 1 implementation. Branch protection is optional here.
COUnT explicitly approved API 0.1 and the HTML structural-checking proposal
on 29.11.2026 and authorized main integration after successful checks.
Individual approvals by Artush and Hayk are not claimed.

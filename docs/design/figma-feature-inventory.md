# Figma Make — полный статический инвентарь функций

09.12.2026. PASS: оригинал доступен. Это анализ исходников, не запуск макета и
не ручная визуальная приёмка. Скрипты/зависимости архива не исполнялись и не
устанавливались. Для чтения Git packs использованы только git index-pack/show.

Источники:

- `Build Coding Adventure.make`, SHA-256
  `80e5ebd18156c4ebbf8450876991ce432ce27ce697b47f3f518fbdedb9ccf91d`;
  вложенный `make_repos/g3qaup.zip`, manifest v2, основной snapshot
  `370f75f239f12975c76e3a56b90665a486be57bd`. Доступен 71 путь: UI, game,
  Payload collections/API/auth, настройки сборки/развёртывания и assets.
- `easy-learn-figma-design-reference.zip`, SHA-256
  `f88157b55b859a0dcac6c6d6dbac7635ede41e8eab33508ac9a4d7d1765d7684`:
  сокращённый набор 17 файлов, полезен для UI, но не включает весь backend оригинала.
- `.make` также содержит canvas.fig, thumbnail, meta, ai_chat и LFS images.
  История чата и бинарный canvas не считаются доказательством работающей функции.
  Ниже приведены компоненты из основного исходного snapshot, а не догадки по картинке.

Пути ниже относительны к snapshot оригинала. P0 — до зависимой функции,
P1 — ближайшая продуктовая волна, P2 — после базового прогресса. Ни одна
перечисленная будущая функция не считается реализованной этой инвентаризацией.

## Игрок и награды

1. **Профиль.** `src/components/adventure/pages.tsx:Profile`, `state.tsx:usePlayerState`;
   баннер с большим аватаром, именем, уровнем/рангом, четыре карточки метрик,
   полоса рангов. Назначение — личный обзор. Easy Learn: отсутствует. FE: профиль,
   loading/error/empty; BE: приватный профиль и агрегаты с проверкой владельца.
   Зависимости: аккаунты и Progress Engine. P1, Wave 3.2; наградные метрики — 3.3.

2. **Аватары.** `pages.tsx:Inventory`, `icons.tsx:Avatar`, `state.tsx:preference`;
   pilot/spark/phantom, карточки с кнопкой выбора и замками 0/3/8 миссий.
   Easy Learn: нет. FE: выбор/состояние сохранения; BE: допустимые ID, владение
   и серверный unlock, без произвольных upload. Зависимости: профиль/прогресс.
   P1, Wave 3.2; наградные unlock — 3.3.

3. **XP и уровни.** `state.tsx:completionXP/usePlayerState`, `campaign.ts:xpFor`,
   `shell.tsx:Progress/Chrome`, `gameplay.tsx:Gameplay`; XP pills, progress bar,
   уровень `1 + floor(xp/400)`. Easy Learn: отсутствуют. FE: только показ серверного
   баланса; BE: reward ledger и атомарная выдача. Зависимости: versioned Completion.
   P0 перед любыми наградами, Wave 3.3. Прототипные формулы не утверждены.

4. **Ранги.** `pages.tsx:Profile`, `state.tsx:rankNames/rankThresholds`;
   rookie/explorer/developer/warrior/master, щиты и выделенный текущий ранг.
   Easy Learn: нет. FE: шкала; BE: версионированная серверная политика ранга.
   Зависимости: XP. P2, Wave 3.3.

5. **Монеты.** `state.tsx:questCoins/usePlayerState`, `pages.tsx:Inventory/Quests`,
   `shell.tsx:Chrome`; gem icon и счётчик. В оригинале вычисляются из завершений,
   миров и квестов; у гостя есть демонстрационная прибавка. Easy Learn: нет.
   FE: полученный баланс; BE: ledger с защитой от повторного начисления.
   Зависимости: Completion/XP/квесты. P1, Wave 3.3. Магазин/платежи не обнаружены.

6. **Streak.** `state.tsx:getStreak`, `pages.tsx:Profile`, `shell.tsx:Chrome`;
   огонь и число дней. Easy Learn: нет. FE: счётчик и объяснение периода; BE:
   календарная политика timezone, серверные timestamps, правила пропущенного дня.
   Зависимости: история Completion. P2, Wave 3.3. Демо-прибавка +5 не переносится.

7. **Достижения.** `pages.tsx:Achievements`; четыре цветные карточки значков
   first/builder/gate/world, earned/locked, общий счётчик. Easy Learn: нет.
   FE: каталог и состояния; BE: уникальная выдача по проверенному событию.
   Зависимости: прогресс и политика наград. P1, Wave 3.3.

8. **Инвентарь.** `pages.tsx:Inventory`; сетки аватаров и наград миров,
   equipped/locked. Easy Learn: нет. FE: доступность/выбор без локальной выдачи;
   BE: ownership и серверные unlock. Зависимости: профиль и награды.
   P2, Wave 3.3; базовый выбор аватара относится к 3.2.

9. **Сундуки.** `pages.tsx:Inventory` (picked/earned, chest-inspector);
   цвет мира, кнопка openChest, раскрываемая панель с замком/галочкой.
   Это просмотр награды за последний уровень, случайный loot не найден.
   Easy Learn: нет. FE: раскрытие; BE: entitlement/идемпотентная выдача после
   завершения мира. Зависимости: все миссии мира и ledger. P2, Wave 4.4.

10. **Квесты.** `pages.tsx:Quests`, `atlas.tsx:QuestList`, `state.tsx:questCoins`;
    ежедневные и недельные панели, полосы выполнения и награды. Easy Learn: нет.
    FE: срок/состояние; BE: календарные окна, серверные агрегаты и уникальные claims.
    Зависимости: Completion, timezone, retention и ledger. P2, Wave 3.3.

11. **Leaderboard.** `pages.tsx:Leaderboard`; строки с местом, аватаром, XP,
    подсветка себя. В исходнике явно demoRank и жёстко заданные NovaByte/LoopSmith/
    PixelWarden/CipherFox/SyntaxScout. Easy Learn: нет. FE: настоящие loading/empty;
    BE: только реальные агрегаты, политика видимости/имён и защита от накрутки.
    Зависимости: аккаунты/XP/privacy review. P2, Wave 4.4. Демо-рейтинг не переносить.

## Обучение, доступ и оболочка

12. **Playground.** `gameplay.tsx:Playground/Editor`, `game/sandbox.ts:runSnippet`;
    переключатель мира, редактор, preview/console. JS/Python ограничены разбором
    арифметики/строки в console.log/print; это не полноценный runtime.
    Easy Learn: нет. FE: отдельный лабораторный маршрут; BE/runtime: отдельно
    согласованный способ проверки и изоляции. Зависимости: threat model runner,
    лимиты и review. P2, Wave 4.4; JS/Python обучение — 4.2/4.3 после своих gates.

13. **Регистрация, вход и выход.** `pages.tsx:Auth/Settings`,
    `src/app/(frontend)/api/player/route.ts:GET/POST`, `src/lib/app-auth.ts:createAppAuth`,
    `src/collections/Players.ts:Users`; двухколоночная auth-panel с рисунком,
    email/password/name, busy/error, app-session cookie. Оригинал содержит реальный
    Payload auth path, а не только кнопки. Easy Learn: нет аккаунтов ученика.
    FE: формы/ошибки; BE: нативные Django auth/session, CSRF, rate limits, политики
    пароля/сброса/удаления. Зависимости: auth contract/review. P0, Wave 3.2.
    Next/Payload/JWT cookie настройки не переносить.

14. **Onboarding.** `pages.tsx:Onboarding`, `atlas.tsx:WorldCards`,
    `state.tsx:preference`; выбор мира и переход к первой непройденной миссии.
    Easy Learn: есть обычный выбор миров, отдельного onboarding нет. FE: короткий
    сценарий; BE: preference/homeWorld и server next_mission. Зависимости:
    профиль/Progress Engine. P1, Wave 3.2.

15. **Настройки.** `pages.tsx:Settings`, `shell.tsx:ThemeSwitch/LanguageSwitch`;
    строки theme/language/account с иконками, выход. Easy Learn: работает Dark/Light
    и хранится только тема; отдельной страницы/аккаунта нет. FE: экран и состояния
    сохранения; BE: ограниченные preferences. Зависимости: аккаунт и переводы.
    P1, Wave 3.2. Управление звуком/уведомлениями в этом компоненте не обнаружено.

16. **Локализация.** `game/strings.ts:text`, `campaign.ts:say`,
    `shell.tsx:LanguageSwitch`, `state.tsx:preference`; ARM/ENG/RUS и lang атрибут.
    Easy Learn: начальные русские строки shell в i18n/ui.js; серверный контент
    только русский. FE: полный словарь, форматирование и lang; BE: локализованные
    версии материалов, fallback без смешения рубрики. Зависимости: ревью переводов
    Hayk. P1, оболочка Wave 3.2, контент по волнам 4.0–4.3.

17. **Прогресс, замки и продолжение.** `atlas.tsx:ContinueCard/WorldDetail/Atlas`,
    `campaign.ts:allowed`, `state.tsx:next/keys/finish`,
    `Players.ts:MissionCompletions`, `api/player/route.ts:complete`;
    trail done/open/locked, карта с прогрессом и CTA продолжить. В оригинале есть
    server completions для аккаунта и localStorage guest; уникальный completionKey
    не содержит версии миссии. Easy Learn: опубликованный каталог без прогресса.
    FE: показывать server state; BE: contract Wave 3.1, versioned attempts/completions,
    guest claim и concurrency. P0, Wave 3.1, контракт пока не согласован.

18. **Миссия, подсказки и редактор.** `gameplay.tsx:Gameplay/Editor`,
    `campaign.ts:starter/solved/validate`; три зоны, hint/reset/check, результат,
    эталонный preview и наградная панель; есть разные режимы задач и вставка блоков.
    Easy Learn: безопасный textarea/preview/check html-01, теперь «Первые слова».
    FE: сохранять оболочку и расширять capabilities; BE: отдельный validator на
    миссию/версию. Зависимости: рубрика Hayk. P0 Wave 3.0, далее 3.1/4.0.
    solved(), приватные ответы и нормализованное сравнение исходной строки не копируются.

19. **Карта/навигация/доступность.** `atlas.tsx:Landing/Atlas/WorldCards/WorldDetail`,
    `shell.tsx:Chrome`, `icons.tsx:Icon/Tech`, `styles.css`;
    sidebar, mobile overlay, breadcrumbs, skip link, цветные миры и оригинальные
    WebP. Easy Learn: большая часть shell/art/theme восстановлена Wave 2.1.
    FE: сохранять доступность и адаптивность; BE: реальные published tracks вместо
    прототипного campaign. Зависимости: текущий catalog API. P0, поддержка Wave 3.0.

20. **CMS и инфраструктурные части.** `src/payload.config.ts`, collections
    Admins/Media/Folders/Tags, app/(payload) admin/API/GraphQL routes,
    `.well-known/oauth-protected-resource`, lib/make-site-settings/make-custom-code,
    `.figma/make/*`, package/Next config. Это CMS/media/admin/MCP/Make hosting,
    не дополнительная учебная механика. Easy Learn: Django admin и локальные assets.
    FE: нет запланированного переноса; BE: только собственные Django операции по
    отдельной необходимости. Зависимости: security/deployment review. P2,
    вне утверждённых волн; не заменять архитектуру и не импортировать custom scripts.

## Что не переносится и что остаётся непроверенным

В `state.tsx` гостю добавляются демонстрационные 840 XP, 160 монет, 5 дней streak
и дополнительные quest counters. Гостевые completion в localStorage не являются
доказательством. `campaign.ts:validate` содержит клиентские ответы и строковую
нормализацию; `gameplay.tsx` показывает simulatedOutputs. Эти механизмы не импортированы.
Серверный Payload code path тоже не считается прошедшим Django security review.

В основном snapshot не найдены отдельные экран магазина, платежи, чат, социальные
подписки или настоящий произвольный JS/Python runner. Не делать вывод об их
наличии по иконкам/маркетинговым строкам. Поведение оригинала в браузере NOT RUN;
текущие проверки Easy Learn описаны в итоговом отчёте. Лицензии уже интегрированных
art/fonts сохранены; этот инвентарь не предоставляет новых прав на чужие материалы.

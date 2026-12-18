# Wave 3.1 — контракт прогресса

Статус: СОГЛАСОВАН COUnT по предложениям Artush, 18.12.2026. Владельцы: Artush — backend/данные,
COUnT — frontend/архитектура/безопасность, а также критерии, контент и зависимости html-02/03 (будущие задачи Hayk переданы COUnT с 18.12.2026; авторство прежних материалов не изменяется).
Одобрение COUnT передано владельцем count-rzy в текущем задании. Предложения
Artush из корневой копии включены ниже. Повторное согласование базовых параметров
не требуется. Реализация и закрытие gates этим одобрением не подтверждаются;
в базе 769fd70 Attempt/Completion и progress endpoints отсутствуют.

## Владение и гостевая сессия

Backend создаёт случайную серверную Django-сессию через CSRF-защищённый
`POST /api/guest-session/` с `{}`. Cookie HttpOnly/Secure в production,
SameSite=Lax, same-origin. Секретный идентификатор не возвращается JSON и не
хранится в localStorage. Ответ 201: `{"actor":"guest","expires_at":"ISO-8601 UTC"}`;
повторный POST с живой сессией — 200 без новой личности. Срок гостя:
30 дней неактивности, абсолютный предел 90 дней; purge — ежедневно, в течение
24 часов после истечения срока.
GET `/api/progress/` не создаёт сессию; без неё 401 `guest_session_required`.

Права определяются только cookie; user_id/actor_id/owner/reward/passed от клиента
не принимаются. Frontend отвечает за запрос, показ состояния, повтор после сети и
отмену устаревшего UI. Backend определяет публикацию, доступ, зависимости,
версию, проверку, завершение и производный прогресс.

## Версия и Attempt

`Challenge.content_version` уже добавлена Wave 3.0 (html-01 = 2). Менять учебный
смысл, критерии или валидатор можно только с увеличением версии. Старые попытки
содержат свою версию и никогда не становятся успехом новой версии автоматически.
Редакционные изменения без влияния на зачёт требуют отдельной политики ревью.

Запрос:

```http
POST /api/challenges/html-01/attempts/
X-CSRFToken: <token>
Idempotency-Key: <random UUID>
Content-Type: application/json

{"content_version":2,"code":"<p>Добро пожаловать на остров!</p>"}
```

Backend проверяет опубликованность, зарегистрированный validator этой версии,
unlock, 32 KiB UTF-8/64 KiB body, rate limit. Attempt: серверные UUID, actor,
mission_id, content_version, created_at UTC, passed, публичный feedback,
code_digest (для сравнения повторов, не доверенный proof). Код по умолчанию
не сохранять; если нужен для восстановления — отдельно согласовать срок и права.
Сам check Wave 3.0 не создаёт Attempt и не выдаёт токен завершения.

Ответ 201:

```json
{
  "attempt_id":"server-uuid",
  "mission_id":"html-01",
  "content_version":2,
  "passed":true,
  "feedback":[],
  "completion":{"id":"server-uuid","created":true},
  "world_progress":{"track":"html","completed":1,"published_total":3,"next_mission_id":"html-02"}
}
```

Для неуспеха `passed:false`, подходящий feedback, `completion:null`. Повтор
того же ключа с тем же телом возвращает исходный ответ 200; с другим телом —
409 `idempotency_conflict`. Ключ scoped по actor+endpoint, хранить 24 часа;
клиент сохраняет ключ только до окончательного ответа на конкретную попытку.
Истёкший ключ не отменяет уникальность Completion. Отказ rate limit до выполнения
не закрепляет ключ. Ответы private/no-store, ID чужих объектов не раскрываются.

## MissionCompletion, атомарность и unlock

В одной транзакции: записать Attempt, при passed создать Completion с уникальным
`(actor, mission_id, content_version)`, затем подготовить progress. При гонке
уникальное ограничение возвращает существующий Completion; нет второй награды.
Completion ссылается на успешный Attempt той же личности/миссии/версии.
Отдельного endpoint «зачесть по passed:true» не существует. Прогресс считается
только по текущим опубликованным версиям, старые результаты доступны как история.

GET `/api/progress/`:

```json
{
  "worlds":[{"track":"html","completed":1,"published_total":3,"planned_total":7}],
  "missions":[
    {"mission_id":"html-01","content_version":2,"state":"completed"},
    {"mission_id":"html-02","content_version":1,"state":"available"},
    {"mission_id":"html-03","content_version":1,"state":"locked","requires":["html-02"]}
  ]
}
```

Число 3 здесь иллюстрирует будущую Wave 3.1, сейчас опубликована одна миссия.
Неопубликованные миссии не получают доступный редактор. Unlock считает backend
по утверждённому графу и текущим версиям, независимо от нарисованного замка.
Обновление html-01 может снова заблокировать зависимости; миграцию учебных
достижений согласовывать явно, никогда не переносить passed автоматически.

## XP и перенос в аккаунт

В Wave 3.1 XP не начисляется. Будущая Wave 3.3: серверный ledger с уникальным
completion_id+reward_kind, версия таблицы наград, только транзакционное начисление.
Frontend показывает полученную сумму, не вычисляет или отправляет её как факт.

После аутентификации (будущая Wave 3.2) CSRF POST `/api/progress/claim-guest/`
с `{}` переносит только гостя из текущей cookie в текущий аккаунт. Сервер блокирует
обе личности; объединяет Completion по mission/version, сохраняет provenance,
не дублирует награды, помечает гостя claimed и ротирует сессию. Повтор идемпотентен.
Не принимать произвольные guest IDs, не выдавать чужой прогресс. Конфликт claimed
другим аккаунтом — 409 без раскрытия аккаунта. Требуются rollback и audit без кода/PII.

## Ошибки и приёмка

400 invalid_input; 401 guest_session_required; 403 forbidden или mission_locked;
404 unpublished/unknown; 409 content_version_conflict/idempotency_conflict;
413 request_too_large; 415 unsupported_media_type; 429 rate_limited с Retry-After;
503 progress_unavailable при отказе записи. При сбое записи успех не возвращать.
Утверждённые лимиты и retention перечислены ниже. Техническая связь retention
Attempt с постоянным Completion требует безопасного решения перед миграциями.

Критерии выхода Wave 3.1:

1. Согласование COUnT+Artush зафиксировано; COUnT утвердил содержание и критерии html-02/03; Artush провёл независимую ручную проверку обучения.
2. Изолированные пользователи/гости, CSRF/Origin, expired cookies, чужие ID и
   восстановление из backup проходят отрицательные проверки.
3. Двадцать конкурентных повторов создают один Completion; повтор с изменённым
   телом отклонён; отказ SQLite fail-closed без ложного успеха и частичного прогресса.
4. Старая версия/клиентское passed не зачтены; цепочка unlock проверяется сервером.
5. После reload прогресс восстанавливается с сервера; pending/stale/network UI
   честный; fixture не сохраняет награды. Три реальные HTML-миссии проходят gate.
6. Purge retention имеет boundary/concurrency tests и план supervised scheduling;
   Artush предоставляет ручную проверку, включая мобильную клавиатуру.

## Утверждённые предложения Artush (Backend/Data)

- Django + SQLite; guest — 30 дней неактивности, абсолютный предел 90 дней.
- Attempt — 90 дней; Idempotency-Key — 24 часа.
- Решения не сохраняются; только SHA-256 digest. Лимиты 32 KiB code / 64 KiB body.
- Ежедневная management command удаляет просроченные данные в течение 24 часов.
- Только успешный Attempt создаёт Completion, атомарно, без дублирования.
- Progress/unlock определяет backend; XP и claim отложены до следующих волн.
- Обязательны CSRF, изоляция гостей, 20 конкурентных запросов, rollback и версии.

### Технический вопрос для реализации Artush

Completion должен ссылаться на успешный Attempt, но Attempt удаляется через
90 дней. Нельзя каскадно терять актуальное завершение или бесконечно хранить
Attempt вопреки retention. До миграций Artush должен определить и проверить
сохранение доказательства происхождения Completion при purge Attempt; этот
вопрос не отменяет утверждение остальных параметров. Backend-код этой поставкой
не изменяется. Реализация purge/rollback и независимое ревью ещё не выполнены.

## Контентная поставка COUnT

Готовые публичные payloads и короткие главы: [html-02](../learning/wave-3.1/html-02-v1.json),
[html-03](../learning/wave-3.1/html-03-v1.json). Точные рубрики, эталоны, ошибки и
условия публикации — [handoff](../learning/wave-3.1/README.md). Это утверждение
содержания и рубрик перед регистрацией validators, без объявления миссий опубликованными.

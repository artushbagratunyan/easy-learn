# Wave 3.1 — контракт прогресса

Статус: СОГЛАСОВАН COUnT по предложениям Artush, 18.12.2026. Владельцы: Artush — backend/данные,
COUnT — frontend/архитектура/безопасность, а также критерии, контент и зависимости html-02/03 (будущие задачи Hayk переданы COUnT с 18.12.2026; авторство прежних материалов не изменяется).
Артуш делегировал COUnT утверждение технических решений Wave 3.1; это не передача backend-реализации или миграций. Одобрение COUnT передано владельцем count-rzy в текущем задании. Предложения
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
code_digest (для сравнения повторов, не доверенный proof). Исходный код не сохранять ни в Attempt, ни в Completion, idempotency cache или логах. Восстановление прогресса не означает восстановление исходного решения.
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
MissionCompletion — самостоятельная долговременная запись, а не представление
Attempt. Минимальные сведения: собственный серверный UUID, actor (владелец),
mission_id, content_version, completed_at UTC и provenance_kind=`validated_attempt`.
Эти поля записывает только доверенный сервер при успешной проверке; version
однозначно определяет утверждённый validator/rubric. Текущее время повторной
попытки не заменяет completed_at первоначального Completion.
Nullable `attempt` указывает на первоначальный успешный Attempt той же
личности/миссии/версии; при удалении Attempt — SET_NULL. Связь проверяется при
создании, её отсутствие после purge не означает отсутствие доказанного зачёта.
Provenance — факт доверенной серверной проверки конкретной версии в указанное
время, а не бессрочная копия исходной попытки. Не переносить в Completion код,
code_digest, feedback, IP, cookie/session secret, idempotency key или snapshot
Attempt. Сырой Attempt UUID после SET_NULL отдельно не дублировать.
Проверять актуальную принадлежность, уникальность и версию независимо от наличия
FK. Старые записи Completion не переписываются при новом неуспехе, retry или
обновлении каталога. Удаление гостя по его retention удаляет его данные, включая
Completion; долговременность не отменяет срок жизни владельца.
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
Утверждённые лимиты и retention перечислены ниже. Решение по долговременному Completion принято COUnT; реализация и доказательства остаются задачей Artush.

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

### Утверждённое решение retention и provenance

Attempt удаляется по created_at + 90 суток; ежедневная очистка завершает удаление
в течение 24 часов после границы. FK Completion.attempt = SET_NULL, без CASCADE
и без PROTECT, который бесконечно удерживал бы Attempt. Purge не удаляет и не
обнуляет поля Completion: id, actor, mission_id, content_version, completed_at,
provenance_kind. Прогресс, unlock и будущий reward ledger используют Completion,
а не INNER JOIN с существующим Attempt. Для отсутствующей/неопубликованной новой
версии сохраняется исторический Completion, но он не даёт актуальный unlock.

Idempotency хранится 24 часа и scoped по actor+endpoint. Cache хранит fingerprint
тела и исходный ответ, без code; fingerprint и code_digest не являются proof.
Purge Attempt через 90 дней не продлевается повторным запросом. После истечения
ключа новая проверка может создать новый Attempt, но уникальность Completion
сохраняется. После истечения гостя старый ключ нельзя применять к новой личности.
Нет автоматического retry изменённого тела или повторного POST под новой сессией.

Приёмочные тесты Artush (пока НЕ выполнены):

- На `90 суток - 1 мкс` Attempt остаётся; ровно на границе и после неё удаляется;
  повтор purge идемпотентен. Для живого владельца Completion и GET progress/unlock
  неизменны, nullable FK очищен, исторические версии сохранены.
- Двадцать конкурентных POST с одинаковым ключом/телом: один Attempt и один
  Completion, 201/200 с исходным ответом. Иной body/version с живым ключом — 409.
  Разные ключи для одного успешного mission/version: разные Attempt, один Completion.
- На границе 24 часов ключ истекает, но Completion не дублируется; его id,
  completed_at и provenance неизменны. Нельзя присвоить чужой Attempt или неуспех.
- Purge одновременно с новой попыткой/чтением progress: транзакции не теряют
  Completion и не дают частичный успех. Ошибка записи вызывает rollback/503;
  восстановление из backup не создаёт повторный зачёт/награду.
- Истёкший гость (30 дней неактивности или абсолютные 90) теряет доступ;
  guest purge удаляет его данные, другой гость не получает их по UUID или ключу.
- Проверить DB, логи и idempotency cache: нет исходного кода; digest/feedback
  исчезают с Attempt. Без FK сохраняется только минимальный provenance выше.

Backend-модели, миграции, транзакции, management command, scheduling и rollback
реализует Artush. COUnT не реализует их этой поставкой. Независимое ревью,
нагрузка SQLite и deployment evidence остаются открытыми.

## Контентная поставка COUnT

Готовые публичные payloads и короткие главы: [html-02](../learning/wave-3.1/html-02-v1.json),
[html-03](../learning/wave-3.1/html-03-v1.json). Точные рубрики, эталоны, ошибки и
условия публикации — [handoff](../learning/wave-3.1/README.md). Это утверждение
содержания и рубрик перед регистрацией validators, без объявления миссий опубликованными.

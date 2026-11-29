# Easy Learn — Wave 1: Frontend Foundation COUnT

29.11.2026, Asia/Yerevan. Ветка `feat/count-learning-foundation`.
PR: [#16 → dev](https://github.com/artushbagratunyan/easy-learn/pull/16).
**Подготовлена собственная frontend-часть; Wave 1 целиком не закрыта.**
Main, ветки Artush/Hayk и чужие Issues не меняются.

## Исходное состояние и границы

Чистая dev `c14f916116f960c7fa036f52c97dc2d5339971f9`, актуальная после fetch;
origin соответствует заданному репозиторию. Главная, список/страницы миров и
404 находились в монолитном App.jsx; 8 frontend/6 backend tests, health и CI
уже существовали. У Hayk обнаружен дополнительный `18d2bfc` в его ветке;
он не интегрировался и не редактировался. Исходные Wave 0 документы прочитаны;
Issues #5–#12 просмотрены. Issue #5 покрывает общую Wave 1 и остаётся открытой.

Локальный `Build Coding Adventure.make` доступен: просмотрены meta, исходники
gameplay/pages snapshot `370f75f...` и thumbnail (пустой). Сохранены существующие
фиолетовая палитра, четыре акцента, landing и семантика трёх зон миссии.
Next/TypeScript, игровая авторизация, XP, unlock, runner и имитация результатов
из референса не переносились. Интерактивная Figma/browser QA не заявляется.

## Архитектура и изменённые файлы

- `frontend/src/App.jsx` — совместимая точка экспорта; `app/App.jsx` — маршруты;
  `AppLayout`, `CatalogProvider`, `RouteEffects` — оболочка, источник и
  focus/scroll при навигации. Добавлена ссылка пропуска к main.
- `pages/{Home,Worlds,World,Lesson,Mission,NotFound}Page.jsx` — страницы.
  Landing перенесён с исходной разметкой и текстами.
- `components`: Header/Footer/Navigation/WorldCard, MissionCard, Breadcrumbs,
  LoadingState/ErrorState/EmptyState/ResourceState и безопасный ContentText.
- `features/learning/worlds.js` — прежние визуальные метаданные, не прогресс.
  `fixtures/html-01.json` — минимальная производная утверждённого материала.
- `services/{catalogApi,catalogSchema,catalogFixtures,resourceRequest}.js` —
  transport, public allowlists, dev transport и управление запросами;
  `hooks/useCatalogResource.js` — resource state/retry/cleanup.
- `styles/{global,components,pages,learning,responsive}.css` и styles.css —
  существующие стили разделены, новые страницы адаптивны по CSS; добавлены
  focus/hover/active/disabled/reduced-motion. Физическая адаптивность не проверена.
- `frontend/package.json`, `vite.config.js` — явные fixture-команды и запрет
  fixture production build, существующий same-origin proxy сохранён.
- `frontend/tests`: исходные 8 адаптированы к source provider; новые catalog
  и learning tests. `tools/sync-learning-fixture.mjs` — генерация/проверка
  минимального fixture из утверждённого Markdown, без стороннего парсера.
- README/ARCHITECTURE/TASK и этот отчёт — состояние собственной реализации.

Backend, package-lock, зависимости, API-контракт и исходный контент Hayk
не изменялись. Никаких Django-моделей, endpoints или миграций не добавлено.

## Маршруты и поведение

`/`, `/worlds`, `/worlds/:slug`,
`/worlds/:slug/lessons/:lessonSlug`, `/missions/:missionId`, wildcard 404.
Проверяется формат идентификаторов, идентичность API-ресурса и принадлежность
урока миру. Ошибки источника, пустые каталоги и неизвестные ID различаются.
Breadcrumbs и доступные материалы дают рабочие ссылки; history back/forward
проверена в memory router. Для production host необходим SPA fallback к
index.html; Vite dev/preview его предоставляют. Реальный browser refresh/history
не проверялся, HTTP отдача вложенных путей и SSR проверены отдельно.

World: название, описание, цели уроков, уроки и summary миссий с уровнем и
зависимостями. Счётчики различают опубликованные описания и план семи миссий.
Доступность/прогресс пользователя не выдумываются. Mini-course: цель, plain-text
объяснение, code fences как текст, связанные миссии, соседние уроки при наличии.
Видео/анимации предусмотрены как последующее подключение контента.

Mission: все публичные поля, три зоны — теория/подсказки, стартовый текст,
будущий preview/result. Подсказки используют native details/summary. Две кнопки
disabled с объяснением; нет редактора, iframe, POST, запуска или успеха проверки.
`final-01` принимает null track/lesson и четыре related_tracks; пятого мира нет.
Детальная final-01 не создавалась: в текущих fixtures её нет.

## API 0.1 и fixtures

Client предоставляет getTracks/getTrack/getLessons/getLesson/getMission и
использует только относительные GET URLs, Accept JSON, credentials same-origin,
redirect:error и AbortSignal. Проверяются HTTP/network ошибки, JSON content type,
синтаксис и типы/длины/enum/ID/порядок списков/UTF-8 размер кода. Ответы
нормализуются явным allowlist; validation_rules/hidden tests/answers и любые
неизвестные поля отбрасываются также во вложенных summaries. Нельзя исправить
утечку в самом backend этим client: сервер по-прежнему обязан не выдавать секреты.
Текст серверной ошибки и stack trace не выводятся пользователю.

Отмена на навигации/unmount выполняется AbortController; ownership flag
запрещает поздний результат даже от transport, игнорирующего abort. При смене
key старое состояние не отображается; retry создаёт новый запрос. Начальные
resource snapshots нужны для SSR-тестов; в браузере запросы выполняет тот же hook.

По умолчанию реальный API; backend пока содержит только health, поэтому 404
каталога — честное состояние. Нет скрытого fallback. `npm run dev:fixtures`
(или `dev:fixtures:lan`) явно включает dev mode и постоянную подпись источника.
Fixture transport проходит через те же paths, schema validation и ошибки.
Четыре мира берутся из существующих метаданных; один урок «Основы HTML» и
html-01 — из API 0.1/Wave 0 Hayk. Остальные миры показывают пустые списки.
Новые материалы за Hayk не сочинялись, все 29 заданий не дублировались.

Из корня `node tools/sync-learning-fixture.mjs --check` проверяет соответствие,
без --check явно регенерирует после согласованного обновления источника.
Тесты сравнивают поля, пример, стартовый код, 3 подсказки и 6 публичных критериев.
Production uses API; fixture factory требует development, Vite build с
`--mode fixtures` отклоняется. Обычный bundle проверен на отсутствие fixture
текстов. Для подключения Artush достаточно обычного запуска API-режима, без
переписывания страниц; несовместимый ответ даст format error и потребует сверки
контракта, а не незаметного принятия полей другой схемы.

## Проверки

- `npm ci`: PASS, manifest/lock согласованы; новых зависимостей нет.
- `npm test`: **44 PASS = исходные 8 + 20 catalog + 16 learning**.
  Проверены пять API paths/options, HTTP 400/403/404/429/500, network/JSON/shape,
  приватные поля, пределы/IDs/final, abort/stale/retry, fixture gate/source,
  страницы/состояния/ссылки/безопасный HTML и memory-router back/forward.
- `npm run build`: PASS, 66 modules, около 285.62 kB JS / 90.31 kB gzip.
  `npm run build -- --mode fixtures`: **ожидаемый отказ** development-only guard.
- `npm audit`: 0 vulnerabilities во всех проверенных dependencies.
- Django system check: 0 issues; migration check: No changes detected;
  исходные **6 Django tests PASS**, без изменения backend.
- Реальные HTTP dev и fixtures: по 8 прямых/refresh URLs отдали SPA shell;
  transformed CatalogProvider/MissionPage — 200. Production preview отдал
  вложенные lesson/mission URLs. Это доставка файлов, не исполнение UI браузером.
  Созданные временные серверы остановлены; чужие процессы не завершались.
- Browser inventory: **browser access host unavailable**, browser list пуст.
  Реальные визуальные, mouse/keyboard, scroll/layout, responsive и device
  проверки не выполнялись. Новые PASS в матрицу устройств не добавлялись.
- Первоначальные 7/8 tests после смены источника исправлены адаптацией
  исходного SSR harness к явным данным. Одновременные Vite test servers давали
  HMR-port warning; ненужные HMR/websocket отключены только в tests, повтор
  44 PASS без warning. Проверка fixture builder нормализует CRLF/LF.

GitHub Actions остаётся прежним Foundation CI: frontend npm ci/test/build/audit,
backend install/advisory/check/migration/tests. Для PR #16 нужно SUCCESS на
окончательной head-ревизии перед merge. Фактические CI ссылки и merge SHA
фиксируются в PR и финальном сообщении; успешный локальный тест не называется CI.

## Security review собственного diff

Подтверждённых блокирующих находок не обнаружено в просмотренной поверхности.
Проверено: React escaping всех text/code полей, отсутствие HTML injection,
eval/new Function, iframe/runner, POST check/CSRF bootstrap и absolute localhost
URLs; публичные allowlists, безопасные href из валидированных ID, generic errors,
abort ownership и dev-only fixtures. Новых секретов и зависимостей нет;
локальные БД, .make, .venv, node_modules и dist исключены из Git. Production
сборка не содержит учебный fixture. Django CSRF/CORS/hosts/security не менялись.
Это технический review собственной части и набор unit/SSR checks, не browser
XSS-аудит и не полный security gate будущего продукта.

## Интеграция и оставшиеся зависимости

Собственную часть можно интегрировать в dev независимо от незавершённых веток:
импорты из них отсутствуют, fixture-режим позволяет пройти целевой frontend-путь.
Без fixtures реальная выдача каталога пока ожидает Artush. После успешного CI
PR #16 разрешён merge commit в dev. Main merge запрещён текущим заданием.

От Artush ожидается его read-only каталог по 0.1 и ручные/browser отчёты;
от Hayk — его спецификации экранов/адаптивности и согласованные материалы.
Их код/контент/ветки не выполнялись вместо них. Это зависимости параллельной
работы, а не закрытые здесь задачи или новые назначения.

Следующие действия COUnT: после готовности веток отдельно проверить их diff,
интегрировать по PR, пройти путь без fixture mode на реальном API, сверить
спецификации Hayk и выполнить browser/device/accessibility при доступной среде.
Только после общего gate можно закрывать Wave 1/Issue #5. Wave 2 не начиналась.

## Коммиты

```text
72c6fbe1632a022b1ceed41fffd0b13de25b7bbd refactor: modularize frontend architecture
1d63fc8e9e1e2d3f20cf9cd05286ab302d077f86 feat: prepare catalog API client
3ff0c385f95bc0c70439024cde2181bf9b81af1d feat: add learning navigation and mission foundation
d05bdadc1a52c2cfd05271c4fe96712b8e1a5306 test: cover learning navigation and API states
4bb71079961f9cea722a39dcbad85feabd95c83c fix: align public schema validation with API field types
```

Коммит этого отчёта и итоговый merge commit видны в PR #16 и
`git log c14f916..origin/dev --reverse --format="%H %s"`.

## English status

COUnT's frontend foundation is independently prepared for dev integration.
The landing is preserved; read-only API 0.1 pages and explicit development-only
fixtures cover World → Mini Course → Mission. No backend, new teaching content,
code execution, progress or Wave 2 endpoint is added. Full Wave 1 remains open
pending Artush/Hayk integration and actual browser/device acceptance.

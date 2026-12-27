# FINAL-01 — отчёт проверок

27.12.2026. База: `8bc43c3a752abd1b0cd4c8f45a93945f2eee86bb`.
Исходный hosted CI проверен отдельно от локальных результатов.
Исправление публикации: `9b5bc22`; окончательный код расширенного gate: `7ea8223`.
Последующие исправления test harness не меняют runtime приложения.
Все новые записи и миграции — в тестовых/одноразовых SQLite; Desktop checkout,
пользовательские БД, staging и production не изменялись.

Среда: Windows, Node 24.14.1/npm 11.11.0, Python 3.14.5; новая `.venv`,
hash-locked install из requirements-ci.lock + requirements.lock;
Django 5.2.20, DRF 3.18.3, Vite 7.3.8, Playwright из npm lock.

| Проверка | Статус | Свидетельство и граница результата |
| --- | --- | --- |
| Чистая исходная копия / refs | PASS | Новый network clone, ветка от origin/dev; main/dev/presentation совпадают |
| PR #36–39 | PASS | Live GitHub metadata: MERGED и успешные checks; это исторические PR |
| Hosted CI исходного 8bc43c3 | PASS | [dev run](https://github.com/artushbagratunyan/easy-learn/actions/runs/51265118691), [main run](https://github.com/artushbagratunyan/easy-learn/actions/runs/51265152942) |
| npm ci | PASS | 71 package из lockfile; зависимости не обновлялись |
| Frontend unit/integration | PASS | `npm test`: 63/63 |
| Production build | PASS | `npm run build`: 81 modules; JS 332.38 kB / gzip 104.89 kB |
| npm dependency audit | PASS | `npm audit --audit-level=low`: 0 findings |
| Python dependencies | PASS | Hash-checked install, pip check; текущие PyPI + OSV: 0 известных advisories |
| Django suite после исправления | PASS | 84/84, включая 3 новых regression tests; исходная suite — 81/81 |
| Django system checks | PASS | `manage.py check`: no issues |
| Migration drift | PASS | `makemigrations --check --dry-run`: no changes |
| Production settings | PASS | `tools/check_production.py`; W005/W021 явно отложены до domain review, это не реальный TLS test |
| Upgrade/publication | PASS | Disposable v1→v2→Wave 3.1, dry-run, повтор seed/publication, PK сохранены |
| Intro publication safety | PASS | Изменённые prerequisites/private rules вызывают отказ и сохраняются; dry-run откатывает новые записи |
| Chromium security gate | PASS | Реальный iframe/CSP/DOM/cookie/storage boundary, XSS escaping, отсутствие внешних запросов, Origin/CSRF |
| Live HTML-01→02→03 | PASS | Реальный API, lock/unlock, reload 3/3, scoped preview, lost-response retry |
| 409/429/offline/error/retry | PASS | Browser suites: отказ до reload после terminal 409; 429/network UI; immutable retry body/key; без фиктивного прогресса |
| HTTP concurrency | PASS | 20 same-key POST: 1×201/19×200, один Attempt/Completion; distinct keys не дублируют Completion |
| Rate-limit concurrency | PASS | Legacy HTTP suite после 2 запросов: 8×200/12×429 |
| Retention/fail-closed/key rotation | PASS | Django suite и live purge/POST/GET, 24h/30d/90d boundaries; fallback settings/session tests |
| Синтетический backup/restore | PASS | Отдельная SQLite backup, восстановление: replay и новый key сохраняют исходный Completion |
| Privacy marker | PASS | В базовом полном gate synthetic source marker отсутствует в disposable SQLite и логах |
| Presentation V1 | PASS | Hero/art/marks, четыре мира, Dark/Light persistence, все ссылки, hints/celebration/reload, 6 viewport 320–1920 px, emulated touch, delayed-catalog layout stability, reduced motion |
| Расширенный final gate | PASS | `tools/run_security_gate.py --final-sprint`: exit 0, финальный разрешённый прогон; включает прежние suites, intro publication, presentation и доступные браузеры |
| Chromium 159.0.8154.113 | PASS | Live 6/6, HTML sandbox, две темы, 8 маршрутов × 2 viewport, keyboard/name/alt smoke |
| Firefox 159.0 / build 1572 | PASS | Тот же live сценарий 6/6 в совместимой сборке, временный профиль |
| Edge 159.0.4402.78 | PASS | Тот же live сценарий 6/6, временный профиль |
| Полный accessibility audit | NOT RUN | Базовые keyboard/name/alt smoke отдельно; screen reader, контраст и независимая приёмка не подтверждены |
| Accessibility smoke | PASS | Во всех трёх браузерах: Tab/Enter к первой миссии, один h1 на маршрут, имена кнопок, alt; не WCAG certification |
| Просмотр текущих screenshots | PASS | Главная Dark 1366×594, Light 390×844 и success CSS: нет замеченных обрезаний; это ограниченный просмотр, не pixel-baseline или человеческая приёмка |
| Физические телефоны/планшеты | NOT RUN | Headless viewport/touch/keyboard simulation не заменяет устройство |
| Человеческая UX/контентная приёмка | NOT RUN | Независимый reviewer/абсолютный новичок не участвовали |
| Production scheduler/TLS/ACL/реальные backups | NOT RUN | Нужны deployment evidence, restart/rollback и нагрузка целевого окружения |
| Hosted CI окончательного кода FINAL-01 | PASS | [Run 52151328355](https://github.com/artushbagratunyan/easy-learn/actions/runs/52151328355), SHA 7ea8223874fffec8dd55943cf16b8a1b0a5813e5: Frontend, Backend и весь расширенный browser/security job SUCCESS |
| Hosted Firefox / Edge | BLOCKED | Linux job устанавливает только Chromium; дополнительные браузеры не установлены. Локальные три браузера проверены отдельно |
| Hosted CI первой поставки (история) | FAIL | [Run 52149674800](https://github.com/artushbagratunyan/easy-learn/actions/runs/52149674800), SHA 31c0c28: Frontend/Backend PASS, presentation reduced-motion не дождался guest-start после viewport burst. Устранено в окончательном gate |

## Воспроизведение

Из frontend: `npm ci`, `npm test`, `npm run build`, `npm audit --audit-level=low`.
В новой Python 3.14 venv установить hash-locked requirements, выполнить `pip check`
и `python tools/audit_python.py`. Из backend с `DJANGO_DEBUG=1`:
`manage.py test`, `manage.py check`, `manage.py makemigrations --check --dry-run`.
Из корня: `python tools/check_production.py`, `python tools/check_learning_upgrade.py`,
`python tools/run_security_gate.py --final-sprint`.

В Windows при отсутствии загруженного Playwright Chromium задать
`WAVE2_CHROMIUM_PATH` и `WAVE21_CHROMIUM_PATH` на установленный Chrome.
Для отдельной установки Firefox можно задать `FINAL_SPRINT_FIREFOX_PATH` на
точную сборку из `npx --no-install playwright install firefox`; произвольный
Firefox из другого Playwright cache может быть несовместим с протоколом.
Порты 8000/5174/5175 должны быть свободны: runner отказывается использовать чужой
сервер. Каждый набор HTTP/browser tests получает чистое rate window только
в своей disposable базе; production limiter не меняется.
Обычные `--wave21`/`--http-only` сохраняют прежний каталог трёх HTML-миссий.

Локальные логи/screenshots/JSON в `.wave30-qa/final-sprint/` исключены из Git.
Не включаются исходники ученика, cookie, ключи, пользовательские записи или БД.
Последующий commit фиксирует этот отчёт без изменения runtime/test harness;
его точный HEAD и собственные checks отражаются в [Draft PR #40](https://github.com/artushbagratunyan/easy-learn/pull/40).

## Отказы в ходе проверки

- Обычная sandbox-сеть не разрешала DNS GitHub/npm. Разрешённый сетевой повтор
  clone/install/audit прошёл; права ОС/глобальный Git config не менялись.
- Первый Django запуск начался до завершения pip install: отсутствовал rest_framework.
  После завершения установки suite повторена целиком: 84/84 PASS.
- Red tests до исправления доказали молчаливую замену prerequisites и принятие
  private-rule drift; после патча все три regression tests PASS.
- Первый расширенный gate с шестью миссиями остановился на старой проверке
  Wave 3.1, ожидавшей ровно три элемента progress. Исправлен порядок runner:
  прежние suites проходят до публикации intro, затем идут шесть миссий.
  Production API ради теста не менялся.
- Новая keyboard-проверка первоначально нажимала Tab до загрузки React;
  теперь ждёт штатного фокуса main и проверяет переход Tab/Enter в обучение.
- Старый cached Firefox 162 запускался, но отвергал Browser.setDownloadOptions
  протокола текущего Playwright. Загружен совместимый Firefox 159/build 1572
  в ignored `.wave30-qa/browsers`; итоговая таблица относится к нему.
- В ограниченной Windows-среде совместимый Firefox не мог инициализировать
  registry (`nsIWindowsRegKey.create`), Edge закрывался до контекста: BLOCKED.
  Выполнен разрешённый повтор с временными профилями вне ограничений среды;
  защитные настройки приложения и sandbox/CSP не менялись.
- Первый hosted gate прошёл старые browser/HTTP suites и остановился в последнем
  reduced-motion сценарии Presentation V1. Быстрая серия переходов разделяла peer
  read-budget с независимым новым гостем. В disposable runner добавлен явный
  reset только тестового rate window перед этим сценарием и вывод occupancy.
  Сам limiter (120 progress reads/min), API и клиентский retry не изменялись.
- Occupancy hosted run подтвердил 120/120 read-запросов. После исправления
  Presentation V1 прошла; следующий диагностический run выявил отдельный HTTP 429
  каталога для html-03. CatalogThrottle хранит свой 120/min budget в памяти процесса.
  Между независимыми наборами runner теперь перезапускает только свой Django
  process, сохраняя disposable SQLite и прогресс. Лимитеры приложения не менялись.
  Оба отказа подтверждены логами; окончательный hosted прогон прошёл полностью.
- Hosted Actions оставляют информационную аннотацию о Node 20 в прежних action pins;
  runner выполняет их на Node 24, jobs SUCCESS. Массовая замена action pins в этот
  спринт не включалась.

Список открытых release blockers и следующее задание — в [roadmap](03-release-roadmap.md).
Наличие PASS технических gates не закрывает Wave 3.1 или весь проект.

## Подготовка к FINAL-02 — замечания ревью PR #40

Путь Edge теперь задаётся через `FINAL_SPRINT_EDGE_PATH`; прежний стандартный
Windows-путь остаётся fallback. Отсутствующий настроенный exe проверен отдельно:
BLOCKED, без фиктивного PASS и без запуска сетевых сценариев.
Dry-run проверяет снимки всех Lesson/Challenge и обеих M2M-связей на чистом
каталоге и на существующих intro-миссиях. Записи, PK и связи остаются прежними.
Локально повторены frontend 63/63, Django 85/85, build, audits, system/migration
и production checks — PASS. Актуальные browser/hosted результаты и точный
review-fix SHA отражаются в PR #40 до запроса разрешения на merge.

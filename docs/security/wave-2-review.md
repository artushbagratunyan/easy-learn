# Wave 2 — security review

Дата: 02.12.2026. Область: `html-01`, preview, CSRF POST, HTML5 parser и SQLite rate limit. Статус: **browser security gate PASS в headless Chromium**; физические устройства и Firefox остаются отдельной приёмкой.

## Наблюдения и исправления

- Исходный HTML не попадает в trusted DOM через `innerHTML`/`dangerouslySetInnerHTML`; preview токенизирует строку и выпускает только шесть точных тегов без атрибутов, остальное не интерпретируется как HTML. React feedback рендерится текстом. `iframe sandbox=""` не имеет разрешений, а CSP внутри `srcdoc` запрещает активный контент и сеть. Не используется `postMessage`.
- Сервер применяет html5lib 1.1 в strict mode, проверяет дерево/allowlist/атрибуты и не исполняет код. 32 KiB UTF-8 и 64 KiB body ограничивают вход. Неправильный `Content-Length` прежде мог вызвать 500; теперь возвращает безопасный 400/413. Проверка списка отделена от проверки `main`, чтобы сообщать подсказку Hayk по найденной причине.
- Анонимный POST защищён Django CSRF, cookie HttpOnly, в production Secure. `GET /api/csrf/` имеет `no-store`. Frontend посылает same-origin запросы и только `code`; ответы сверяются со схемой. Wildcard CORS/CSRF origins не включены. Ключ rate limit берётся из `REMOTE_ADDR`, не из произвольного forwarding header.
- SQLite rate limiter использует условный update для атомарного бронирования; бесконечный retry-loop заменён максимумом восьми попыток, после исчерпания — fail-closed 429. Просроченные записи удаляются при создании нового окна. При недоступной базе Django возвращает санитизированный 500. Конкурентная нагрузка и объём таблицы в публичной среде не измерены.
- `npm audit --audit-level=high`: 0; `pip-audit --local`: известных уязвимостей нет на установленном наборе пакетов. Python requirements содержат диапазоны Django/DRF, поэтому audit файла с `--no-deps` не применим; проверено фактически установленное окружение.

## Фактическая проверка браузера 02.12.2026

Playwright управлял настоящим Chromium на `/missions/html-01` при запущенных Django и Vite. Проверено фактическое DOM-состояние iframe: пустой `sandbox`, непрозрачный origin `null`, `SecurityError` при доступе к parent DOM, cookie и localStorage. В документе кадра прочитана CSP с `default-src`, `script-src`, `img-src`, `connect-src`, `frame-src`, `form-action` = `'none'`. Ввод опасных строк в редактор оставил их текстом: script/img/iframe/form не появились в preview; не выполнился скрипт, не было внешних запросов.

Для независимой проверки политики в тот же iframe после фильтра preview временно подставлен контролируемый `srcdoc` с script, image, frame, form, popup и top navigation на `127.0.0.1:8765`. Скрипт не исполнился; запрос изображения был зарегистрирован Playwright как попытка и завершился ошибкой `csp`, без завершённого сетевого запроса. Popup заблокирован, отправка формы и навигация верхнего окна не произошли. Недоверенный текст feedback с `<img onerror>` остался текстом в доверенном DOM. Edge прошёл smoke открытия страницы и проверки sandbox. Firefox установлен, но его запуск через Playwright завершился ошибкой; Firefox не отмечен PASS.

Браузерный прогон выявил реальный 403: Vite proxy менял `Host`, но сохранял браузерный `Origin`, поэтому Django отклонял корректный POST. Proxy теперь переводит `Origin` на backend только когда исходный Origin точно совпадает с Host этого Vite-сервера. После исправления браузерный CSRF POST получил успешный ответ; контрольный POST с чужим Origin остался 403.

Ручная проверка физических устройств и Firefox перенесена решением COUnT до публичного стабильного релиза. Перед публичным развёртыванием также нужны HTTP edge body/rate limits и проверка SQLite concurrency/retention под ожидаемой нагрузкой. Повторные локальные `npm audit` и `pip-audit` 02.12.2026 не завершились из-за недоступности npm/PyPI; прежние успешные результаты и CI указаны в итоговом отчёте.

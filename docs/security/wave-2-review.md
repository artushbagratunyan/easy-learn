# Wave 2 — security review

Дата: 01.12.2026. Область: `html-01`, preview, CSRF POST, HTML5 parser и SQLite rate limit. Статус: техническая проверка частично выполнена, **browser isolation gate BLOCKED**.

## Наблюдения и исправления

- Исходный HTML не попадает в trusted DOM через `innerHTML`/`dangerouslySetInnerHTML`; preview токенизирует строку и выпускает только шесть точных тегов без атрибутов, остальное не интерпретируется как HTML. React feedback рендерится текстом. `iframe sandbox=""` не имеет разрешений, а CSP внутри `srcdoc` запрещает активный контент и сеть. Не используется `postMessage`.
- Сервер применяет html5lib 1.1 в strict mode, проверяет дерево/allowlist/атрибуты и не исполняет код. 32 KiB UTF-8 и 64 KiB body ограничивают вход. Неправильный `Content-Length` прежде мог вызвать 500; теперь возвращает безопасный 400/413. Проверка списка отделена от проверки `main`, чтобы сообщать подсказку Hayk по найденной причине.
- Анонимный POST защищён Django CSRF, cookie HttpOnly, в production Secure. `GET /api/csrf/` имеет `no-store`. Frontend посылает same-origin запросы и только `code`; ответы сверяются со схемой. Wildcard CORS/CSRF origins не включены. Ключ rate limit берётся из `REMOTE_ADDR`, не из произвольного forwarding header.
- SQLite rate limiter использует условный update для атомарного бронирования; бесконечный retry-loop заменён максимумом восьми попыток, после исчерпания — fail-closed 429. Просроченные записи удаляются при создании нового окна. При недоступной базе Django возвращает санитизированный 500. Конкурентная нагрузка и объём таблицы в публичной среде не измерены.
- `npm audit --audit-level=high`: 0; `pip-audit --local`: известных уязвимостей нет на установленном наборе пакетов. Python requirements содержат диапазоны Django/DRF, поэтому audit файла с `--no-deps` не применим; проверено фактически установленное окружение.

## Открытые gates

Фактическая браузерная проверка CSP/sandbox и отсутствия внешних запросов **BLOCKED**: browser control host недоступен, попытка открыть Firefox истекла по тайм-ауту. Статический тест `srcdoc` не является доказательством браузерной изоляции. Ручные браузерные/устройственные сценарии — **PENDING**. Не отмечать security gate PASS и не выпускать публичный релиз до повторной проверки. Перед публичным развёртыванием отдельно настроить HTTP edge body/rate limits и проверить SQLite concurrency/retention под ожидаемой нагрузкой.

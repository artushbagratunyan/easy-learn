# Wave 3.1 — локальная поставка COUnT

База: origin/dev `769fd70effb10128989d186791fa633d188240fe`, свежий изолированный
клон; ветка `feature/count-wave31-content-contract`. Никаких push/PR/merge/deploy.
Одобрение предложений Artush и передача будущих обязанностей Hayk получены от
count-rzy в задании. Историческое авторство не менялось.

## Выполненные пункты TASK

- Wave 3.1 п.1: отражено уже данное утверждение контракта и параметров Artush.
  Канонический документ содержит все предложения, корневая копия стала ссылкой.
- Wave 3.1 п.3 (контент/UX): готовы два публичных JSON payload (html-02/v1,
  html-03/v1), две главы html-foundations, точные рубрики, эталоны, обратная связь,
  приёмочные векторы и условия публикации. Содержание утверждено COUnT в рамках
  поручения; независимая ручная учебная приёмка остаётся NOT RUN.
- README/TASK/ARCHITECTURE и HTML-спецификация синхронизированы с этой поставкой.
  Backend, runtime frontend, fixtures, зависимости, assets и миграции не менялись.

## Фактические проверки

Среда: Node 24.24.0, Python 3.14.11 (uv venv), hash-locked runtime Django 5.2.20.
Из frontend:

```sh
npm ci
npm test
npm run build
npm audit --audit-level=low
```

PASS: установка; 54/54 теста; Vite production build; 0 известных npm уязвимостей.

Из backend:

```sh
uv venv --python 3.14 .venv
uv pip install --python .venv/bin/python --require-hashes --only-binary=:all: -r requirements-ci.lock -r requirements.lock
DJANGO_DEBUG=1 .venv/bin/python manage.py check
DJANGO_DEBUG=1 .venv/bin/python manage.py makemigrations --check --dry-run
DJANGO_DEBUG=1 .venv/bin/python manage.py test
.venv/bin/python ../tools/check_production.py
.venv/bin/python ../tools/audit_python.py
.venv/bin/python ../tools/check_learning_upgrade.py
```

PASS: system check без ошибок; migration drift отсутствует; 61/61 тест;
production check (W005/W021 отложены до доменов); OSV/PyPI — у 8 установленных
пакетов нет известных уязвимостей; disposable upgrade v1 → v2, dry-run rollback,
seed дважды, PK сохранены. Это локальный аудит, не доказательство remote CI.

Контент проверен одноразовым `node --input-type=module` из frontend: оба JSON
проходят существующий parseMission; объединённый мини-курс — parseLesson;
настоящий App/MemoryRouter маршрут `/worlds/html/lessons/html-foundations` через
Vite SSR показывает три главы и ссылки, h1/li примеров экранированы. Исходный
fixture по-прежнему содержит одну миссию. PASS относится к совместимости
контента и SSR; редактор/проверка новых миссий пока не реализованы.

Browser gate — BLOCKED средой, без PASS:

```sh
npx --no-install playwright install chromium
WAVE2_CHROMIUM_PATH=/usr/bin/chromium WAVE21_CHROMIUM_PATH=/usr/bin/chromium backend/.venv/bin/python tools/run_security_gate.py --wave21
PYTHONPATH="$PWD/backend/.venv/lib/python3.14/site-packages" WAVE2_CHROMIUM_PATH=/usr/bin/chromium WAVE21_CHROMIUM_PATH=/usr/bin/chromium backend/.venv/bin/python tools/run_security_gate.py --wave21
```

CDN возвращает HTTP 403. Первый запуск runner разрешил symlink Python из venv
вне окружения и не нашёл Django; явный PYTHONPATH устранил это препятствие.
Повтор успешно применил миграции и seed во временной БД, затем системный launcher
не нашёл `/usr/lib/chromium/chromium` (exit 127). Browser security не выполнен;
Wave 2.1/UX и последующий HTTP concurrency этап — NOT RUN. Runner завершил свои
серверы. Физические устройства, Firefox/Edge, настоящий новичок — NOT RUN.

## Остаток и зависимости

- Artush: guest-session, Attempt, Completion, progress/unlock, validators и
  безопасная публикация/обновление контента. Эти backend-задачи не выполнялись.
- Техническое противоречие: purge Attempt через 90 дней против постоянной ссылки
  Completion на успешный Attempt. Нужна проверенная политика provenance без
  каскадной потери completion или нарушения retention; записано в контракте.
- COUnT frontend progress/reload и новые capabilities/preview profiles ожидают
  backend и отдельного review границ; клиентский passed не подставлен.
- Три рабочие миссии и end-to-end reload — BLOCKED отсутствием backend API.
  Ручная приёмка Artush, гонки/retention/rollback новых моделей — NOT RUN.
- Wave 3.1 не закрыта. Следующие волны не начаты: критерий выхода не достигнут.
- Исправление устаревшей записи SEC-03 в README не входит в контентную поставку:
  фактический lock уже Django 5.2.20, но remote CI здесь не проверялся.

Локальный коммит и переносимый патч проверяются перед передачей; их SHA и
результат проверки указаны в итоговом сообщении, чтобы не создавать самоссылочный
хеш внутри коммита. Публикация не выполнялась и не разрешена этим результатом.

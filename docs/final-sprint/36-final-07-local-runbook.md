# FINAL-07 — локальный запуск и повторяемые проверки

Нужны Python3.14, Node24/npm. Полный 29-миссионный набор интегрирован
в `main` и `dev` после успешного CI. Для воспроизводимого запуска используйте
актуальную основную ветку или соответствующий проверенный GitHub Release. Все команды из корня этого
checkout, если явно не указан backend/frontend. Для новой локальной DB выберите
свой явный `DJANGO_DB_PATH`; не заменяйте существующую учебную базу ради demo.

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install --require-hashes --only-binary=:all: -r backend/requirements-ci.lock
.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm ci --prefix frontend
$env:DJANGO_DEBUG = '1'
$env:DJANGO_DB_PATH = Join-Path (Get-Location) '.wave30-qa/local-final07.sqlite3'
New-Item -ItemType Directory -Force .wave30-qa | Out-Null
.venv/Scripts/python.exe backend/manage.py migrate
.venv/Scripts/python.exe backend/manage.py seed_learning_catalog
.venv/Scripts/python.exe backend/manage.py publish_wave31
.venv/Scripts/python.exe backend/manage.py publish_intro_missions
.venv/Scripts/python.exe backend/manage.py publish_html_island
.venv/Scripts/python.exe backend/manage.py publish_css_kingdom
.venv/Scripts/python.exe backend/manage.py publish_javascript_city
.venv/Scripts/python.exe backend/manage.py publish_python_universe
.venv/Scripts/python.exe backend/manage.py publish_final_mission --dry-run
.venv/Scripts/python.exe backend/manage.py publish_final_mission
.venv/Scripts/python.exe backend/manage.py runserver 127.0.0.1:8000
```

В другом терминале `cd frontend; npm run dev`. Открыть
[приложение](http://127.0.0.1:5173/), карту и `/missions/final-01`.
Финальная миссия видна, но заблокирована до28реальных завершений.
Приложение не имитирует зачёты ради demo. `.env` не загружается автоматически.
Debug/local key не предназначен для deployment; production-инфраструктура
этим runbook не настраивается.

Существующая DB: сначала отдельная проверенная резервная копия. Не удалять,
не reset и не обходить publisher drift отказ. Если исходная html-01/v1 ещё
не обновлена, применить исторический `update_learning_content --from-version 1
--dry-run`, затем явный upgrade по [историческому README](../history/final-07a/README.md).
Обычные publishers повторяемы и сохраняют PK/progress; final publisher не
публикует предыдущие миры автоматически и требует все28текущих версий.

Полная проверка backend запускается **из backend**, иначе Django discovery
из корня может найти0тестов:

```powershell
cd backend
../.venv/Scripts/python.exe manage.py test
../.venv/Scripts/python.exe manage.py check
../.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
cd ../frontend
npm test
npm run build
npm audit --audit-level=low
cd ..
.venv/Scripts/python.exe -m pip check
.venv/Scripts/python.exe tools/audit_python.py
.venv/Scripts/python.exe tools/check_learning_upgrade.py
.venv/Scripts/python.exe tools/check_production.py
.venv/Scripts/python.exe tools/check_python_runtime_gate.py
.venv/Scripts/python.exe tools/run_security_gate.py --final-sprint --pilot --html-island --css-kingdom --javascript-city
.venv/Scripts/python.exe tools/run_python_browser_gate.py --browser all
.venv/Scripts/python.exe tools/run_python_browser_gate.py --browser all --final-mission
.venv/Scripts/python.exe tools/check_python_all_quotas.py
node tools/python_runtime_browser_resources.mjs
```

Для gates нужны свободные8000/5174/5175 и headless браузеры. При необходимости
задайте `WAVE2_CHROMIUM_PATH`, `WAVE21_CHROMIUM_PATH`, `FINAL_SPRINT_FIREFOX_PATH`,
`FINAL_SPRINT_EDGE_PATH`; `PYTHON_GATE_EXECUTABLE` — абсолютный путь к вашей venv.
Доступный Chrome проверяется своим executable, Firefox — Playwright-compatible
сборкой, Edge — установленным Edge. Все test DB одноразовые, рабочие DB не
используются. Отсутствующий browser — BLOCKED, не PASS. Скрипты могут обновить
generated evidence: проверьте diff перед коммитом. Raw logs/screenshots ignored
под `.wave30-qa`; значимые результаты — report35 и PR48 exact final CI.

Это локальная инструкция. Физический телефон, LAN/TLS/backup/ACL/deployment,
хостинг/домен/PostgreSQL не входят в текущий этап и здесь не настраиваются.

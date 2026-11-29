# Easy Learn

Образовательное приключение по HTML, CSS, JavaScript и Python. Внешний вид опирается на Figma Make **Build Coding Adventure**; исходники макета не задают архитектуру приложения.

## Состояние проекта

Первый каркас: React + Vite на обычном JavaScript, Django + Django REST Framework, SQLite. Главная и страницы четырёх миров показывают визуальное направление. API пока содержит только `GET /api/health/`. Редактор, вход, задания, проверка кода и сохранение прогресса ещё не реализованы. Не вводите настоящий пользовательский код или секреты в этот прототип.

## Локальный запуск

Нужны Node.js с npm и Python версии, совместимой с `backend/requirements.txt`.

В первом терминале PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DJANGO_DEBUG = '1'
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Проверка API: `http://127.0.0.1:8000/api/health/` возвращает `{"status":"ok"}`. При `DJANGO_DEBUG=1` используется только локальный временный ключ. Для любого другого режима задайте `DJANGO_SECRET_KEY` и `DJANGO_ALLOWED_HOSTS`; пример переменных есть в `backend/.env.example`. Файл `.env` не читается автоматически.

Во втором терминале:

```powershell
cd frontend
npm ci
npm run dev
```

Откройте адрес, который напечатает Vite (обычно `http://127.0.0.1:5173/`). Vite направляет запросы `/api` на Django. `npm run build` собирает фронтенд в `frontend/dist/`.

## Документы

### Проверка телефона и планшета в LAN

По умолчанию `npm run dev` доступен только на этом ПК. Для временной проверки
из **одной доверенной частной сети** оставьте Django на `127.0.0.1:8000`, а
во frontend выполните `npm run dev:lan`. Команда явно включает LAN и фиксирует
порт 5173; если он занят, завершите свой предыдущий Vite или выберите другой
порт явно, затем укажите его в URL. Не завершайте чужие процессы.

В PowerShell выполните `ipconfig` и найдите IPv4 активного Wi-Fi/Ethernet
адаптера (например, `192.168.1.20`, не VPN/виртуального адаптера). На телефоне
в той же сети откройте `http://192.168.1.20:5173/`, затем
`http://192.168.1.20:5173/api/health/`. Относительные запросы `/api` проходят
через Vite; `changeOrigin` меняет Host для Django на loopback, поэтому
расширять `DJANGO_ALLOWED_HOSTS` не нужно. Это не отключает CSRF и не делает
будущие изменяющие запросы автоматически доверенными.

Firewall оставьте включённым. Если он блокирует проверку, разрешите только
нужный Node/порт 5173 для частной сети и при необходимости ограничьте правило
локальной подсетью средствами Windows; после теста закройте Vite/удалите
временное правило. Не используйте публичный Wi-Fi, проброс портов, публичные
туннели и `allowedHosts: true`. При сбое проверьте IPv4, профиль сети, client
isolation роутера, VPN и firewall, сохранив фактическую ошибку.

Техническая LAN-проверка не заменяет физическую: iPhone остаётся **BLOCKED**,
Android tablet — **PENDING** по [матрице](docs/device-browser-matrix.md).

### Проверки каркаса

Frontend: `npm ci`, `npm test`, `npm run build`, `npm audit`.
Backend (при `DJANGO_DEBUG=1`): установка `requirements.txt`, `manage.py check`,
`manage.py makemigrations --check --dry-run`, `manage.py migrate --noinput`,
`manage.py test`. Полный CI описан в `.github/workflows/ci.yml`.

Миссии пока запланированы: **7/7/7/7 + 1 итоговая = 29**, а не реализованы.
Все публичные API кроме health описываются как будущий контракт.

- [План задач](TASK.md)
- [Архитектура](ARCHITECTURE.md)
- [Требования безопасности](SECURITY.md)
- [Реестр и первая миссия Hayk](docs/learning/wave-0-content.md)
- [Единый API-контракт](docs/api-contract.md)
- [Решения и согласование](docs/wave-0-decisions.md)
- [Итоговый отчёт Wave 0](docs/wave-0-final-report.md)

Файл `Build Coding Adventure.make`, если он находится в рабочей папке, — пользовательский экспорт дизайна. Он не является частью запускаемого приложения и не должен автоматически добавляться в коммиты.

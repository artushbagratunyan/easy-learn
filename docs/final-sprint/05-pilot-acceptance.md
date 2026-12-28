# FINAL-02 — приёмка пилота

Вход: PR #40, проверенный исходный HEAD `1607264`; замечания исправлены на
`d6ac516344ed3c3a592f7c6dd7385654a0b52abb`. COUnT отдельно разрешил merge PR #40
в текущем задании. GitHub: MERGED, merge-коммит
`0e21d2d1e37fd1469cee38b8f9ebabd8a4a8da51`; от него создана feature/final-sprint-02.
Это разрешение не распространяется на merge FINAL-02, deployment или release.

**Final Review & Acceptance, 28.12.2026:** PR #41 на входном SHA
`5346d569c86482c3b3ee13740a73b719e0edf5d4` подтверждён как Draft,
CLEAN/MERGEABLE, без новых замечаний; локальный HEAD и remote совпали,
рабочая копия была чистой. Runtime/tools после успешного CI не менялись.
Android-пилот запущен на существующей базе; отчёт COUnT и C-01–C-04 получены ниже.

## Результаты и границы доказательств

| Проверка | Статус | Что именно подтверждено |
| --- | --- | --- |
| Review-fix PR #40 | PASS | Настраиваемый FINAL_SPRINT_EDGE_PATH; dry-run не меняет Lesson/Challenge/связи, в том числе на существующем intro-каталоге |
| CI review-fix SHA d6ac516 | PASS | [Run 52153135169](https://github.com/artushbagratunyan/easy-learn/actions/runs/52153135169), все 3 jobs SUCCESS |
| Дополнительные браузеры | PASS / BLOCKED различены | Windows Chromium/Firefox/Edge прошли; отсутствующий Edge override отдельно дал BLOCKED; Linux CI не выдаёт отсутствующие browsers за PASS |
| Повтор базовых проверок | PASS | 63 frontend, 85 Django, build, npm/PyPI/OSV audits, system/migration/production checks; полный Windows gate |
| Новый полный цикл шести миссий | PASS | pilot_acceptance_check.mjs: 12 реальных POST, все 6 циклов и server 6/6; наличие текста не доказывает понятность новичку |
| Совместный FINAL-02 gate Windows | PASS | --final-sprint --pilot, exit 0: прежние security/API/HTTP suites + полный pilot + presentation + Chromium/Firefox/Edge |
| Hosted FINAL-02 SHA 0739812 | PASS | [Run 52155140495](https://github.com/artushbagratunyan/easy-learn/actions/runs/52155140495): Frontend, Backend и новый полный browser/pilot job SUCCESS |
| Hosted входного SHA 5346d56 | PASS | [Run 52155933815](https://github.com/artushbagratunyan/easy-learn/actions/runs/52155933815): все три jobs SUCCESS; повторный полный локальный прогон без изменений кода не требовался |
| Локальный human launcher | PASS | Шесть versions/health, отдельные DB/key, запуск на выбранном LAN IPv4, --stop/cleanup и повторный запуск проверены; source SHA e0e78e5 |
| Структура предложенного графа | PASS | 29 уникальных ID, 7/7/7/7+1, все ссылки валидны, циклов нет; это не approval целей |
| PC human acceptance | PASS | Со слов COUnT: «pass», «Проверен только ПК», «windows 11, firefox, андройд не проверял»; версия Firefox/Windows build не предоставлены |
| Физический Android / клавиатура | PASS | Новый ручной отчёт COUnT 28.12.2026: POCO X6 Pro, HyperOS 3, Firefox, «полный PASS» переданного сценария; точные версии Firefox и базового Android не сообщены |
| Сохранение существующей пилотной базы | PASS | Перед запуском создан согласованный private backup SQLite/key; integrity_check OK, исходный ключ неизменён, все прежние MissionCompletion сохранены |
| Полная независимая педагогическая/a11y приёмка | NOT RUN | Собственное автоматическое тестирование её не заменяет |
| Runtime HTML-04 | NOT RUN / не опубликован | Контракт C-03 утверждён, но validator/renderer/publication не реализованы; каталог по-прежнему 6/29 |

## Автоматическая матрица учебного цикла

Обозначения: **PASS/FAIL** после фактического прогона.
Сценарий идёт из hero соответствующего мира по реальной ссылке миссии.

| Миссия | Мир → миссия | Теория/инструкция/starter | Все hints | Неверный/верный ответ и feedback | Next/lesson | Reopen/reload/server completion |
| --- | --- | --- | --- | --- | --- | --- |
| HTML-01 | PASS | PASS | PASS | PASS | PASS | PASS |
| HTML-02 | PASS | PASS | PASS | PASS | PASS | PASS |
| HTML-03 | PASS | PASS | PASS | PASS | PASS | PASS |
| CSS-01 | PASS | PASS | PASS | PASS | PASS | PASS |
| JavaScript-01 | PASS | PASS | PASS | PASS | PASS | PASS |
| Python-01 | PASS | PASS | PASS | PASS | PASS | PASS |

Отдельные базовые suites проверяют гостя/401, lock/unlock, CSRF/Origin,
offline/error/retry, потерянный ответ, 409/429, idempotency/concurrency, retention,
backup/restore и отсутствие learner source в SQLite/logs. FINAL-02 повторяет их
через `python tools/run_security_gate.py --final-sprint --pilot`.
Группы тестов получают изолированные тестовые budgets/owned backend process;
production limits и security boundaries не изменяются.

## Локальная сборка для человека

Это локальный development preview реального API, не production deployment.
Production build проверяется отдельно. Гостевая БД:
`.wave30-qa/final02/human/pilot.sqlite3`; стабильный случайный ключ хранится
в закрытом подкаталоге `.private`, никогда не выводится в chat/logs/Git.
Обычная backend/db.sqlite3 и прежние presentation БД не используются.

На данном подготовленном checkout в PowerShell:

```powershell
Set-Location 'C:\Users\HP\Documents\ChatGPT\easy-learn\final-sprint'
.\.venv\Scripts\python.exe tools/run_pilot.py
```

Дождаться **PILOT READY**, проверить напечатанный Source SHA и открыть
`http://127.0.0.1:5173/`. До этого сообщения сервер не считается готовым.
Launcher требует чистого runtime/tools, сверяет все шесть mission versions,
отказывается занимать чужие порты и показывает точный SHA. Остановка — Ctrl+C
в этом терминале: закрываются только его собственные Django/Vite процессы.
Ключ и эта отдельная БД сохраняются для следующего запуска.
Если launcher запущен из фоновой задачи, остановка из второго PowerShell:
`.\.venv\Scripts\python.exe tools/run_pilot.py --stop`.
Это локальный request-файл, не web endpoint и не Stop-Process по произвольному PID.

Если окружения ещё нет: использовать Python 3.14, создать `.venv`, установить
`backend/requirements-ci.lock` и `backend/requirements.lock` с `--require-hashes
--only-binary=:all:`, затем из frontend выполнить `npm ci`. Не заменять lockfile
и не читать секрет вручную. В текущем checkout окружение уже подготовлено.

## Физический Android через доверенную LAN

Телефон и ПК должны находиться в одной доверенной частной Wi-Fi/LAN, без
public tunnel/port forwarding. Firewall не отключать. Проверить адрес и профиль:

```powershell
Get-NetIPConfiguration | Where-Object IPv4DefaultGateway |
  Select-Object InterfaceAlias,@{n='IPv4';e={$_.IPv4Address.IPAddress}}
Get-NetConnectionProfile | Select-Object InterfaceAlias,NetworkCategory
```

Выбрать IPv4 своего доверенного адаптера (не VPN/виртуального и не Public-сети).
Остановить предыдущий launcher Ctrl+C, затем, подставив **свой** адрес:

```powershell
.\.venv\Scripts\python.exe tools/run_pilot.py --lan-host 192.168.1.10
```

`192.168.1.10` — пример, не заявленный адрес этого ПК. Launcher принимает только
RFC1918 IPv4, привязывает Vite к указанному локальному адаптеру, Django оставляет
на 127.0.0.1:8000. На телефоне открыть напечатанный `http://<IPv4>:5173/`, затем
`http://<IPv4>:5173/api/health/` → `{"status":"ok"}`. Origin/CSRF остаются включены;
wildcards ALLOWED_HOSTS/CORS/allowedHosts не добавляются.

При блокировке разрешить Node/5173 только в частном профиле штатным Windows
диалогом или адресным правилом администратора; не открывать 8000 в сеть.
Если профиль/доступ неизвестен — остановиться и записать BLOCKED, не обходить
защиты. Этот HTTP-показ допустим только внутри доверенной LAN, не для публикации.

На подготовленном ПК обнаружен Wi-Fi **192.168.11.53**. Исходный профиль Public;
COUnT явно подтвердил доверие к сети и разрешил изменить только Wi-Fi на Private.
Изменение выполнено и перепроверено; VPN и правила Firewall не менялись.
Команда для текущего адаптера: `python tools/run_pilot.py --lan-host 192.168.11.53`.

Переданный проверяющему запуск: **http://192.168.11.53:5173/**, Source SHA
`e0e78e5569f233e88829f357d956ba84f5e2588f`. Стабильный ключ/БД сохраняются при
stop/restart; человек получил ссылку и сценарий. Активный launcher оставлен для
приёмки, последующие изменения документации не меняют его runtime.

PC и Android имеют разные гостевые сессии. localhost и LAN-IP — разные origins;
не ожидать переноса прогресса между ними или устройствами. Для чистого нового
прогона использовать приватное окно; не удалять БД с прежними результатами.

## Короткий ручной сценарий, 15–25 минут на устройство

1. Зафиксировать SHA, устройство/ОС/браузер, viewport/масштаб. Открыть обе темы,
   четыре мира, навигацию и ссылку начала HTML. Все подписи читаемы, controls доступны.
2. В HTML-01 начать гостя. Прочитать теорию и сформулировать своими словами,
   что требуется изменить. Отправить starter: понятная ошибка, нет ложного успеха.
   Открыть подсказки по очереди: код/прогресс не меняются сами. Исправить p/div.
3. Успех → следующий этап HTML-02. Пройти headings, затем HTML-03 списки.
   Между этапами обновить страницу, вернуться через мир. Completion сохраняется,
   исходник редактора возвращается к starter; закрытая версия не зачтена клиентом.
4. Через свои миры пройти CSS-01, JavaScript-01, Python-01. В каждой: теория,
   starter fail, hints, correct solution, feedback, reopen. После последней
   опубликованной миссии доступен мини-курс, а отсутствующая новая миссия не выдумывается.
5. Включить offline через browser tools/отключение Wi-Fi, попытаться проверить.
   Должна быть понятная ошибка и ручной retry, без фиктивного Completion. Вернуть
   сеть, повторить; исходный uncertain body/key не подменяется автоматически.
6. Android: фокус редактора → показать клавиатуру, ввести/исправить несколько
   строк, закрыть клавиатуру, прокрутить к check/feedback/hints и обратно. Проверить
   обе темы, portrait/landscape, меню/возврат. Ничто не перекрывает без возможности
   прокрутить/найти check. Отметить реальную удобность и понятность, не только наличие.
7. PC: пройти основные controls Tab/Shift+Tab/Enter, проверить visible focus,
   что редактор не захватывает Tab навсегда. Сообщения понятны без одного цвета.

Не выполнять destructive reset. 409/429/lost-response/idempotency имеют отдельные
автоматические сценарии; вручную записывать их только если они фактически получены,
не спамить production-подобный API ради искусственного PASS.

## Ожидаемые решения для проверяющего

HTML-01: `<p>Добро пожаловать на остров!</p>`.
HTML-02: h1 «HTML Island», h2 «Первый маршрут», исходный p.
HTML-03: h1 «Снаряжение», ul с «Карта», «Фонарь», h2 «Перед выходом»,
ol с «Проверь рюкзак», «Открой карту».
CSS-01: `.portal { background: #8b5cf6; border-radius: 16px; }`.
JavaScript-01: `console.log("Привет, JavaScript!");`.
Python-01: `print("Привет, Python!")`.
Проверка новичком должна сначала идти без чтения этих ответов; иначе она
подтверждает работоспособность controls, а не самостоятельную понятность.

## Форма отчёта / дефекта

```text
Проверяющий и роль (владелец / независимый новичок):
Source SHA и URL origin:
Дата, устройство/модель, ОС, браузер/версия:
PC: PASS / FAIL / BLOCKED / NOT RUN
Физический Android: PASS / FAIL / BLOCKED / NOT RUN
Миссии: HTML-01 __ HTML-02 __ HTML-03 __ CSS-01 __ JS-01 __ Python-01 __
Темы / меню / навигация / keyboard / scroll / check доступность:
Reload/server progress / offline/retry:
Где пришлось угадывать инструкцию или читать готовое решение:
Дефект ID, severity, миссия/шаг:
Шаги воспроизведения:
Ожидалось / фактически:
Screenshot/video (без cookie, секретов и личных данных):
Результат повторной проверки и SHA после исправления:
```

Исторически COUnT подтвердил PASS только ПК (Windows 11 / Firefox), а Android
был NOT RUN. В Final Review 28.12.2026 получен отдельный физический отчёт:
«poco x6 pro HyperOS 3, полный PASS»; браузер уточнён как Firefox.
Точные версия Firefox и базовая версия Android не предоставлены; не выводить
их из HyperOS 3. Контекст переданной сборки — SHA 5346d56, LAN URL выше.

Слово «полный» относится к переданному физическому сценарию: шесть миссий,
обе темы, навигация, reload/offline-retry, клавиатура, прокрутка и доступность
кнопки проверки. Дефектов в отчёте владельца не заявлено. Это **ручной отчёт
владельца**, не автоматическое доказательство и не независимый проход новичком.
При изменении runtime для нового Source SHA требуется применимый повтор.

## Пауза перед Final Review (история)

По просьбе COUnT работа остановлена перед сном. Локальный launcher останавливается
с сохранением отдельной БД/ключа; повторный запуск — команда LAN выше. Проверить
завтра hosted CI последнего HEAD Draft PR #41, затем физический Android и решения
по content/HTML-04/scope. Последний полностью проверенный hosted SHA 0739812 — PASS;
новые проверки последующей поставки не ожидаются в рамках этой короткой паузы.

## Решения владельца и готовность к FINAL-03

Разрешение merge PR #40 — **получено и выполнено**. Merge FINAL-02 — **не разрешён**.

| Решение | Статус 28.12.2026 | Принятый объём |
| --- | --- | --- |
| C-01 | APPROVED | Сохранить три упрощённые вводные цели и перенести старые навыки по контракту 06 |
| C-02 | APPROVED | Принять последовательность 29 миссий и три дополнительных ребра; registry пока не изменён |
| C-03 | APPROVED | Точный HTML-04/v1, фиксированные src/href/alt, схематический безопасный preview без расширения CSP, схема/CC0-1.0 |
| C-04 | APPROVED | Вариант A — полноценный гостевой продукт 29/29; B не выбран |

Основание: явное подтверждение COUnT «Явно утверждаю C-01, C-02, C-03 и C-04
в указанном объёме». PC и физический Android приняты владельцем; технические
критерии подтверждены CI. В рамках данного Final Review FINAL-02 подготовлен
к слиянию после проверки итогового документационного HEAD; точный SHA/checks
отражаются в [PR #41](https://github.com/artushbagratunyan/easy-learn/pull/41).
Merge без нового отдельного разрешения не выполняется.

Подготовлено [конкретное задание FINAL-03 — HTML-04–07](09-final-03-task.md).
Его реализация в этой задаче не начинается. Новые подробные рубрики HTML-05–07
согласуются в следующем этапе; уже утверждённый HTML-04 повторно не согласуется.
Полный независимый pedagogical/a11y review и production gates остаются отдельно;
Wave 3.1 и весь продукт автоматически завершёнными не объявляются.

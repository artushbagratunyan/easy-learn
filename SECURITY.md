# Безопасность Easy Learn

**Текущий security snapshot — FINAL-07B.** Контракт33 утверждён владельцем на
 e4cc25c/PR48. Реализована композиция четырёх существующих07validators и
 независимых preview; численные caps/CSP/sandbox/CSRF/Origin/rates/ownership
 не ослаблены. [Scoped self-review](docs/security/final-07-implementation-review.md)
 и [фактический gate report35](docs/final-sprint/35-final-07b-completion.md)
 имеют приоритет над историческими proposal/status ниже. Это не независимый
 аудит или production acceptance. Хостинг/домен/PostgreSQL/production явно
 отложены владельцем; работа над ними не начинается.


**FINAL-06A — proposal, не разрешение нового runtime.**
[P-A threat model](docs/security/final-06-python-threat-model.md) задаёт
pre-parse/AST/type/loop/fuel/call/heap/output limits и parser supply-chain gate.
Контракты Python02–07 ждут явного owner approval; нет eval/exec/исполняющего
compile/subprocess с learner source,imports или host handles.
Python01/v1 и прежние CSP/sandbox/CSRF/Origin/progress protections сохраняются.
[Независимое ревью05B](docs/final-sprint/21-final-06-independent-review.md).

> **FINAL-05B:** [модель угроз JavaScript](docs/security/final-05-javascript-threat-model.md)
> и [точный язык/миссии](docs/final-sprint/17-javascript-city-contract.md) APPROVED
> на HEAD30b96be. Новый evaluator интерпретирует bounded typed AST data, не
> исполняет learner source через JS/Python runtime. Client illustration получает
> только виртуальные controls; нет DOM/network/storage capabilities или bridge.
> Old JS01/CSP/sandbox/progress сохраняются. [Implementation review](docs/security/final-05-javascript-implementation-review.md)
> · [Результаты](docs/final-sprint/20-javascript-city-implementation.md).

> **FINAL-04B:** новые CSS AST/finite IR и fixed-template/hash-only preview
> проверяются отдельно от прежнего HTML/introCSS01. CSP/sandbox/CSRF/Origin/rates
> и server-owned progress не ослаблены. [Review](docs/security/final-04-css-implementation-review.md).
> `private_criteria` и reference публичного repo не секретны; исключение из API
> является payload minimization, не anti-cheat или доказательством самостоятельности.
> Native style integrity fail-closed: без Web Crypto (HTTPS/localhost) preview
> недоступен; raw CSS/unsafe-inline fallback отсутствует.


> **FINAL-03 / HTML-05–07:** точные рубрики и bounded HTML5 fragment/document
> parsing; явные закрытия, namespace/unknown attrs/duplicate attrs/repair reject.
> Для HTML-07 новый scoped typed document preview без DOMParser/innerHTML.
> Неизменённые CSP/empty sandbox, только attribute-free body; learner a/img
> не активируются. Сервер не fetch/execute, Completion остаётся server-owned.
> [Review](docs/security/final-03-html-completion-review.md) и
> [evidence](docs/final-sprint/10-html-island-implementation.md).
> Ручная PC/physical Android приёмка **NOT RUN (owner-deferred)**.

> **FINAL-03 / HTML-04:** новые a/img — только входные данные строгого scoped
> validator. Пустой iframe sandbox и CSP (включая `img-src 'none'`) не расширены.
> В доверенном DOM нет learner HTML/URL: схема использует только константные
> src/href/alt после ограниченного lexer. SVG CC0 проверяется по SHA-256;
> scripts, external references и foreignObject отсутствуют. Сервер сохраняет
> CSRF/Origin, owner lock, version guard, replay/429/413 и лимиты исходника.
> [Threat checks, evidence и manual gaps](docs/final-sprint/10-html-island-implementation.md).

> **Исторический снимок FINAL-01, 27.12.2026:** каталог был дополнен вводными CSS-01,
> JavaScript-01 и Python-01. Их грамматики проверяются как данные, произвольный
> код не исполняется: CSS ограничен двумя свойствами, JS — литеральным
> console.log, Python — AST одной print-команды. Пустой HTML sandbox и CSP
> сохраняются. [Актуальные проверки и ограничения](docs/final-sprint/04-validation-report.md).
> Публикация intro-контента отклоняет расхождения существующих правил/зависимостей;
> для предварительной проверки доступен `publish_intro_missions --dry-run`.

Этот документ задаёт правила для сайта, где посетители будут писать HTML, CSS, JavaScript и Python. Наличие общего требования не означает, что все будущие функции уже реализованы. Wave 3.1 добавляет серверный гостевой прогресс для трёх HTML-миссий, проверку их версий и retention. JS/Python по-прежнему не исполняются; аккаунты и награды отложены. Порядок работы с новыми данными — в [Wave 3.1 operations](docs/security/wave-3.1-operations.md). История проверок хранится в [security review Wave 2](docs/security/wave-2-review.md) и последующих отчётах.

## Сообщить об уязвимости

Не публикуйте рабочий эксплойт, чужой код или персональные данные в обычном GitHub Issue. Для приватного сообщения используйте **Report a vulnerability** в разделе **Security** репозитория, если GitHub Private Vulnerability Reporting включён. Пока этот канал не настроен, свяжитесь с владельцем репозитория напрямую согласованным с командой способом. Команда должна подтвердить получение, оценить влияние, устранить проблему и согласовать публикацию деталей после исправления. Сроки реакции и поддерживаемые версии будут указаны перед первым публичным релизом.

## Границы доверия и угрозы

Недоверенные данные: код ученика, названия и описания профиля, ответы API, параметры URL, сообщения между окнами, файлы и учебный контент из внешних источников. Доверенные компоненты: приложение React, Django API, база и учётные данные сервера. Даже учебный контент перед публикацией проходит ревью; сохранённый пользовательский код никогда не становится доверенной разметкой.

Приоритетные угрозы: сохранённый и отражённый XSS, выход кода из предпросмотра, доступ к чужому прогрессу, CSRF при сессионной аутентификации, инъекции, злоупотребление API и запуск произвольного Python на сервере.

## Обязательные правила реализации

### Пользовательский код и XSS

Для текущего HTML-пилота preview получает только синтезированный `srcdoc` с точными разрешёнными тегами без атрибутов и экранированным текстом. `iframe sandbox=""` не имеет разрешений; CSP документа запрещает сеть и активный контент. Их фактическое применение проверено в headless Chromium; см. review Wave 2. Проверка физических устройств и оставшихся браузеров обязательна до публичного стабильного релиза.

- Показывать исходный код как текст в редакторе и результатах. В React не вставлять его через `dangerouslySetInnerHTML`; не использовать `innerHTML` для ответов, имён, ошибок и подсказок. Не строить HTML, CSS или JavaScript в доверенном DOM из строк пользователя.
- HTML/CSS preview размещать в отдельном `iframe` с `sandbox` без `allow-same-origin`; не давать доступ к родительскому DOM, cookies и storage. Для JS preview понадобится `allow-scripts`, но сочетание `allow-scripts` с `allow-same-origin` на одном origin запрещено. Предпочтителен отдельный origin для preview. Запретить навигацию верхнего окна, формы, popups и загрузки, если они не нужны заданию.
- Для preview задать строгую CSP с явным решением по скриптам и сетевым обращениям; проверить фактическое применение CSP к `srcdoc`/preview-документу во всех поддерживаемых браузерах. Не считать CSP заменой sandbox и безопасного вывода.
- Если `postMessage` необходим, принимать только ожидаемые сообщения от текущего `iframe.contentWindow`, проверять схему, тип, размеры и идентификатор текущего запуска. У sandboxed документа без `allow-same-origin` origin может быть `null`, поэтому одной проверки `event.origin` недостаточно. При отдельном origin проверять его точное значение дополнительно. Никогда не принимать через сообщения команды на выполнение кода в основном приложении.
- Не исполнять код ученика через `eval`, `new Function`, обработчики событий в доверенном документе или React-компоненте. Сохранённый код, публичные решения и сообщения об ошибках проверять на XSS отдельно.

### API, доступ и данные

- Django ORM для обычных запросов; если нужен raw SQL, параметры передавать отдельно и проводить ревью. SQLite не устраняет риск SQL-инъекций.
- Для каждой операции с попыткой, прогрессом и профилем проверять пользователя и право на конкретный объект на сервере. Не принимать `user_id`, роль, награды или успешность задания как доказанный факт от клиента.
- При cookie/session auth использовать Django CSRF middleware и CSRF-токен для изменяющих запросов. CORS и SameSite не заменяют CSRF-проверку. Cookies в production — `Secure`, `HttpOnly`, осмысленный `SameSite`; сайт только через HTTPS.
- Ограничивать тип, длину, размер и частоту запросов на сервере; отдельно ограничить вход, отправку решений и запуск проверок. Возвращать безопасные ошибки без stack trace и секретов. Логи не должны содержать пароли, токены и полный приватный код без необходимости.
- Секреты передавать через переменные окружения/secret store; `.env`, базы, артефакты сборки и `node_modules` не коммитить. Зависимости фиксировать lockfile и проверять на известные уязвимости.

### Выполнение заданий

- Не выполнять присланный Python внутри Django, его worker-процесса или на том же хосте без отдельной доказанной изоляции. До готовности runner Python-задания должны работать без произвольного серверного исполнения.
- Для будущего runner: одноразовая среда без секретов и доступа к БД, запрет сети по умолчанию, лимиты CPU, памяти, времени, процессов, диска и вывода, очистка после задания и отдельное ревью модели изоляции. Web Worker улучшает отзывчивость интерфейса, но сам по себе не защищает сервер и не заменяет браузерную изоляцию.
- Проверка результата должна быть серверной или иной доверенной, когда результат влияет на прогресс/рейтинг. Клиентский preview даёт обратную связь ученику, но его сообщение нельзя считать доказательством успешного прохождения.

### Развёртывание и SQLite

- Текущая SQLite — выбор для начальной версии и локальной разработки. Файл БД хранить вне публичной раздачи, исключить из Git, ограничить права ОС и делать проверяемые резервные копии.
- Перед публичным запуском проверить параллельные записи попыток/прогресса и операционную модель: SQLite допускает одного писателя одновременно. При блокировках, очередях записи, нескольких экземплярах приложения или требованиях к высокой доступности перейти на PostgreSQL через проверенные миграции и резервное копирование.
- Перед production установить `DJANGO_DEBUG=0`, уникальный `DJANGO_SECRET_KEY`, явный `DJANGO_ALLOWED_HOSTS`, HTTPS, корректные trusted origins и заголовки безопасности. Запустить `python manage.py check --deploy`; проверять настройки на фактическом домене.

## Проверка перед каждым публичным релизом

### PQS-02 (03.12.2026)

Hash-locked зависимости, CI/browser gates, очистка rate-limit IP и плановая
ротация ключей описаны в [hardening review](docs/security/pqs-02-hardening-review.md).
Порядок запуска retention worker, ограниченный срок fallback keys и rollback —
в [operations](docs/security/pqs-02-operations.md). Поддержка PQ-TLS не включена;
реальное production deployment и физическая приёмка остаются отдельными gates.

### Уточнение Wave 0 (29.11.2026)

- Базовый статический review каркаса и анализ известных уязвимостей зависимостей
  не являются полным аудитом будущего продукта. Фактические результаты,
  ограничения и проверенные коммиты записываются в `docs/security/wave-0-review.md`
  и итоговом отчёте. Будущие preview, auth, validator и runner ещё отсутствуют.
- `npm run dev` остаётся на loopback. `npm run dev:lan` — явное временное
  разрешение слушать интерфейсы ПК только в доверенной частной сети; Firewall
  остаётся включённым, без публичного туннеля или проброса портов. Django
  остаётся на `127.0.0.1:8000`; Vite меняет только Host proxy-запроса.
- Не добавлять wildcard ALLOWED_HOSTS/CORS/CSRF origins или `allowedHosts: true`.
  `changeOrigin` не отключает проверку Origin/CSRF. Для будущих POST точные
  доверенные origins и получение токена настраиваются отдельно; анонимный check
  также должен проходить явную CSRF-защиту согласно API 0.1.
- Будущие проверки: max 32768 bytes UTF-8 кода и 65536 bytes тела запроса,
  ограничения фактического потока до разбора; структурный HTML5-парсер без
  исполнения/загрузки ресурсов; allowlist элементов, безопасные ошибки и
  rate limiting. В Wave 0 это контракт, а не реализованные механизмы.
- При `DJANGO_DEBUG=0` ключ обязателен, HTTPS redirect и годовой HSTS включены
  по умолчанию, cookies Secure/HttpOnly. HSTS subdomains/preload не включаются
  без проверки реальных доменов. Прокси-заголовки HTTPS не считаются доверенными
  автоматически. Перед production по-прежнему обязателен deployment review.
- Health принимает только GET/HEAD. Каталог и endpoint отправки кода отсутствуют.
  Main milestone Wave 0 не означает разрешение публичного запуска.

Техническая основа: [Vite server options](https://vite.dev/config/server-options)
и [Django deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/).

### Checklist публичного релиза

1. Обновить список точек ввода и границ доверия; пересмотреть XSS в редакторе, preview, результатах, профилях и сообщениях.
2. Проверить sandbox, CSP, `postMessage` и отсутствие доступа к cookies/родительскому DOM на реальных браузерах.
3. Проверить CSRF, доступ к чужим объектам, SQL-запросы, ограничения размера/частоты и безопасные ошибки.
4. Проверить настройки production, секреты, зависимости, резервные копии и поведение SQLite под ожидаемой нагрузкой.
5. Проверить runner отдельно, если он появится. Записать результат аудита в `docs/security/` без секретов и деталей эксплуатации. Открытые Critical/High или незавершённый аудит блокируют релиз.

## Источники

- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP CSP Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)
- [MDN: iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- [Django: deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/)
- [Django: SQLite notes](https://docs.djangoproject.com/en/5.2/ref/databases/#sqlite-notes)
- [SQLite: Appropriate Uses](https://www.sqlite.org/whentouse.html)

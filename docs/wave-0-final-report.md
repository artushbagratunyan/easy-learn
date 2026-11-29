# Easy Learn — Wave 0: финализация и интеграция

**Дата:** 29.11.2026 (Asia/Yerevan). **Ответственный:** COUnT.
Репозиторий: [artushbagratunyan/easy-learn](https://github.com/artushbagratunyan/easy-learn).

**Wave 0 завершена как интеграционный milestone.** PR
[#13 dev → main](https://github.com/artushbagratunyan/easy-learn/pull/13)
слит после успешного CI. Проверенный merge-коммит:
`bf2ae3c897fbf28b767efb67567f87532b79caed`. Все три original commits
участников достижимы из удалённой main; дерево main совпало с dev.
Это не публичный релиз. Финальная редакция отчёта только фиксирует уже
выполненную интеграцию и затем синхронизируется через документационные PR.
Git history содержит точные SHA всех таких служебных merge-коммитов.

## 1. Исходное состояние

Рабочая папка `C:\Users\HP\Desktop\easy-learn`, чистая `dev`.
`origin` — нужный GitHub URL; после разрешённого fetch:
dev `ffba63a2bb4bcaed552fe5a13d92869b9539690d`,
main/default `8c215a36c99c1d8c0ac5ede5b74a2c589db957bb`.
Каркас ранее интегрирован PR #1 только в dev. Участники представили
`feat/artush-setup` и `feat/hayk-registry`; их PR до работы не было.
Rulesets пусты, main/dev без защиты. Текущая учётная запись count-rzy имеет
push/triage/pull, без admin/maintain. По уточнению пользователя Branch
Protection не блокирует Wave 0 и дополнительные права не запрашиваются.
Локальные БД, venv и экспорт дизайна существовали и сохраняются вне Git.

## 2. Artush: review и исправления

Полностью просмотрен исходный `2fbfbd98ece2cd6a18911e2725400b6055ed7961`.
Отчёт тестирования был записан в API proposal, а proposal — в manual report;
device/browser matrix была пуста. Содержимое перенесено в правильные файлы,
сохранены автор Artush, дата 29.11.2026 и исходный коммит. Добавлены отдельные
заметки COUnT, матрица и процедура повторения. Desktop PASS — сведения
исходного отчёта; Chrome/Firefox/Edge только AVAILABLE, без отдельного PASS.
iPhone 16 Pro остаётся BLOCKED, Android tablet — PENDING.
Предложение Track/Lesson/Challenge сохранено как исходный материал, его
недостающие типы/IDs/validation/permissions сведены в контракт 0.1.

PR [#2](https://github.com/artushbagratunyan/easy-learn/pull/2) merged в dev
merge-коммитом `4af8f44ef9deffcca885e5512fcc02cb5e0149ff`.
Это документационный этап до появления CI; проверены полный diff и источники,
успешны baseline build/check. Новых физических проверок не заявлено.

## 3. Hayk: review и исправления

Полностью просмотрены `fff8d7b37aa2a08e6361d5da15342deb1fd0821e` (контент)
и `46954889b3c6d61ceedfd0ea9eb78927990641fa` (lockfile).
39 удалённых строк — только libc metadata у 13 optional Rollup packages;
версии/integrity/package.json не менялись. Восстановлены из актуальной dev;
npm ci и build прошли. Dev интегрирована в ветку Hayk merge-коммитом, без rebase.

Реестр: **7/7/7/7 + final-01 = 29** уникальных ID. Все зависимости разрешаются,
граф ацикличен. Цель python-08 сохранена в python-07 и Python-части final-01.
Детальная final-01 остаётся концепцией, не утверждённым заданием.
Первые три: семантическая структура html-01, карточка html-02, навигация html-03.
Из html-01 убрано противоречивое требование ссылок; нужны три текстовых пункта.
Уточнены дерево, порядок, тексты/title, пробелы, allowlist и ошибки парсера.

Экспорт Figma локально доступен. Прочитаны meta и snapshot
`370f75f239f12975c76e3a56b90665a486be57bd`, `src/game/campaign.ts`.
Старая разбивка и названия отличаются; Hayk's registry — учебная переработка,
не буквальная копия макета. Экспорт не добавлен в Git, интерактивная Figma QA
не заявляется. Учебная логика и авторство Hayk сохранены.

PR [#3](https://github.com/artushbagratunyan/easy-learn/pull/3) merged в dev:
`7f7ba4eda1fefd32c08b68e3a6cbccf2523c312d`.

## 4. COUnT: исправления и изменённые файлы

- `frontend/package.json`, `frontend/vite.config.js`, `README.md`: opt-in LAN,
  loopback default/Django, proxy changeOrigin, ipconfig/Firewall/retest instructions.
- `frontend/src/App.jsx`: Python 7, всего 28 + 1 итоговая, подписи запланированных
  миссий вместо утверждений о текущем макете. Дизайн не переработан.
- `backend/config/urls.py`, `settings.py`: GET/HEAD health, production HTTPS/HSTS.
- `backend/config/tests.py`, `frontend/tests/foundation.test.mjs`: smoke tests.
- `.github/workflows/ci.yml`, `tools/audit_python.py`: PR/push CI, зависимости.
- `docs/api-contract.md`, `docs/wave-0-decisions.md`: единый контракт/одобрение.
- `docs/learning/wave-0-content.md`, документы Artush: синхронизация и атрибуция.
- `ARCHITECTURE.md`, `TASK.md`, `SECURITY.md`: RU/EN, количество, состояние,
  правила Git и последовательность будущих волн; прежние нормы количества убраны.
- Этот отчёт и `docs/security/wave-0-review.md`: факты, границы и риски.

Исходные Artush/Hayk файлы интегрированы вместе с оригинальной историей.
Новые редактор, preview, validator, runner, каталог API, learner accounts,
рейтинг, прогресс, модели и миграции не реализованы. Wave 1 не начата.

## 5. Архитектурные решения и согласование

Стек сохранён. В [API 0.1](api-contract.md) Track/Lesson/Challenge имеют типы,
FK/уникальность/порядок/валидацию, стабильные slug/mission IDs. У обычной
миссии track выводится из lesson; final-01 без пятого мира связывает четыре
трека и требует их финальные миссии. Attempt/Progress/User/TestCase — будущие
расширения. Публичные поля используют явный allowlist, скрытые rules/tests
не попадают в API и ошибки.

Mission schema: id, track, lesson, title, objective, description, instructions,
explanation, starter_code, hints, expected_behavior, check_type,
public_criteria, order, difficulty, prerequisites; related_tracks только для final.
Разделены контекст/цель/действие/объяснение/результат; validation_type переименован.
Согласованы GET tracks/track/lessons/lesson/challenge и POST challenge/check,
статусы/единая ошибка/permissions/CSRF, 32 KiB source и 64 KiB HTTP body,
предлагаемый rate limit и структурная проверка без исполнения. html5lib —
кандидат для реализации; версия/совместимость и тесты обязательны до Wave 2.

Пользователь явно подтвердил пакет **от имени COUnT** и разрешил main merge
после успешных проверок; запись в [журнале](wave-0-decisions.md). Отдельное
одобрение редакции Artush или Hayk не приписывается им.

## 6. Технические проверки

- Node 24.14.1/npm 11.11.0, Python 3.14.5, Django 5.2.19/DRF 3.18.3 локально.
- npm ci, manifest/lock consistency и production build — PASS.
- **8 frontend tests PASS**: рендер главной/списка/четырёх миров, unknown
  route/world recovery, URL injection non-reflection, manifest/lock.
  Это SSR route checks без браузера.
- Backend install requirements, pip check, Django check — PASS;
  makemigrations --check --dry-run: No changes detected;
  migrate --noinput: No migrations to apply. **6 Django tests PASS**, включая
  HTTP health, методы/headers, 404 без trace, host/secret/HTTPS policy.
  Тесты SimpleTestCase не используют/не заменяют пользовательскую SQLite.
- Health HTTP 200: напрямую, через loopback proxy и через LAN-IP proxy.
  Восемь URL на LAN-IP отдали SPA shell. Реальный рендер этих маршрутов
  проверен отдельно SSR, не выдаётся за browser-runtime проверку.
- Loopback listener недоступен через LAN-IP; LAN listener включается явно.
  Django loopback сохранён; неожиданный Host → 403, внешнему Origin нет CORS.
  Временные процессы, созданные для проверки, остановлены; Firewall не менялся.
- npm audit: 0 известных уязвимостей. Начальная sandbox-сетевая ошибка audit
  не считалась PASS; повтор с доступом к реестру успешен.
- PyPI advisory check сначала нашёл уязвимый pip 26.1.1; только проектный pip
  обновлён до 26.3; повтор всех шести distributions без активных advisories.
- `check --deploy`: два явно открытых предупреждения W005/W021
  (HSTS subdomains/preload), требующие решения по реальному домену.
- gitignore/отсутствие секретов по сигнатурам/локальных данных в Git,
  структурная проверка реестра и git diff --check — PASS.

Первый SSR-прогон завершился 8 PASS, но teardown пересёкся с Vite dependency
scan и выдал сообщение closed-server. Для тестового Vite отключено ненужное
dependency discovery; повтор 8 PASS без сообщения. Ошибка не скрывалась.

## 7. CI и security

PR [#4](https://github.com/artushbagratunyan/easy-learn/pull/4):
[CI run 46269698601](https://github.com/artushbagratunyan/easy-learn/actions/runs/46269698601),
head `8f87e65`: **Frontend SUCCESS, Backend SUCCESS**, все шаги успешны.
Окончательная ревизия #4 `658e1f7` также прошла
[run 46270113097](https://github.com/artushbagratunyan/easy-learn/actions/runs/46270113097).
Dev `4608305` прошла push CI
[46270221669](https://github.com/artushbagratunyan/easy-learn/actions/runs/46270221669)
и PR #13 CI
[46270229342](https://github.com/artushbagratunyan/easy-learn/actions/runs/46270229342)
до main merge. CI проверяет PR в dev/main и push в эти ветки;
минимальные permissions contents:read. Main post-merge run — **SUCCESS**:
[46270290185](https://github.com/artushbagratunyan/easy-learn/actions/runs/46270290185).
Подробный [security review](security/wave-0-review.md): подтверждённых открытых
блокирующих находок каркаса после исправлений не обнаружено; будущий продукт
и runner этим не сертифицированы. Публичный release gate остаётся обязательным.

## 8. Issues и начало следующих волн

Созданы без assignees, без новых задач Artush/Hayk в текущей Wave 0:

1. [#5 — Wave 1](https://github.com/artushbagratunyan/easy-learn/issues/5):
   навигация и read-only каталог, затем маршрутные/ручные проверки.
2. [#6 — Wave 2](https://github.com/artushbagratunyan/easy-learn/issues/6):
   одна безопасная html-01, editor/preview, структурные проверки и trust boundary.
3. [#7 — Wave 3](https://github.com/artushbagratunyan/easy-learn/issues/7):
   три HTML-миссии и явное решение о гостевом прогрессе/правах.
4. [#8 — Wave 4](https://github.com/artushbagratunyan/easy-learn/issues/8):
   остальные миры, финальная миссия и изоляция Python до исполнения.
5. [#9 — Wave 5](https://github.com/artushbagratunyan/easy-learn/issues/9):
   полный технический/security audit, нагрузка и backup/restore SQLite.
6. [#10 — Wave 6](https://github.com/artushbagratunyan/easy-learn/issues/10):
   release candidate/deployment только после всех подтверждений.
7. [#11 — device/browser follow-up](https://github.com/artushbagratunyan/easy-learn/issues/11).
8. [#12 — optional branch protection](https://github.com/artushbagratunyan/easy-learn/issues/12).

Порядок Wave 1: сверить утверждённый контракт/Issue #5 → уточнить UI состояния
и разрешённый контент → модель/read-only API и frontend navigation → CI,
route/error/accessibility checks → честный ручной отчёт → закрыть критерии
Wave 1. Не переходить к editor/validator раньше следующей волны.

## 9. Авторство, Contributors и границы готовности

Все исходные SHA Artush/Hayk сохранены, без amend/rebase/squash/force push.
GitHub API связывает Artush's original commit с `artushbagratunyan`.
Оба Hayk commits возвращают **author: null** на GitHub при сохранённом original
author `hbabayan939-cmd`; вероятно, исходный email не привязан. Причина связи
аккаунта не подтверждена. Email не менялся, искусственные commits не создавались.
Даже после main merge Hayk может не появиться в Contributors; достижимость
оригинальных commits и отображение статистики — разные проверки.
После main merge GitHub Contributors API всё ещё возвращал только count-rzy
с прежним числом 3; это снимок статистики, не полный список авторов Git.
Возможна задержка обновления. Hayk author:null остаётся отдельным ограничением
связи аккаунта, которое не исправляется ожиданием гарантированно.
Искусственные commits ради статистики не создавались.

Открыто: iPhone BLOCKED, Android PENDING, индивидуальные браузерные прогоны
не подтверждены. Browser automation заблокирована политикой Windows URL
enforcement, визуальная QA не заявлена. HSTS domain policy — до deployment;
Branch Protection — optional. Детальная final-01, parser pin, guest progress,
Python runner и SQLite production suitability — решения соответствующих волн.

Artush и Hayk интегрированы в dev, контракт подтверждён COUnT, технические
проверки и CI окончательных ревизий пройдены, Issues созданы; dev → main
выполнен через PR #13. **Wave 0 закрыта.** На завершении основной интеграции
dev указывала на `460830581f2ac47804cd2f4c6b3fd87d69418bf4`, main — на
`bf2ae3c897fbf28b767efb67567f87532b79caed`, деревья совпали. Последующая
синхронизация этого отчёта не меняет функциональный объём milestone.
Default branch подтверждена как main; ветки участников сохранены.
Приложение не опубликовано, release/tag v1.0 не создан.

## 10. Новые коммиты на момент отчёта

Оригинальные `2fbfbd9`, `fff8d7b`, `4695488` не являются новыми коммитами COUnT.
Новые исправления/merge commits:

```text
ed66468de2029aece2d3d0859f3c04ec02fd5629 docs: fix Artush Wave 0 reports
1fe8a94ca04c5198796b3f0a7c3c5db4041eb67d docs: complete device and browser matrix
4af8f44ef9deffcca885e5512fcc02cb5e0149ff Merge Artush Wave 0 documentation and evidence
ff042064f21973b2e49a76b95b386ade479b9993 Merge current dev into Hayk Wave 0 registry
00ca723e1f86888080b0adffcd5ecf3e673975f3 fix: restore platform dependency metadata
fbd1f54a37ee3be5cab3bae1e34cf568a175c073 docs: finalize 29-mission registry
7f7ba4eda1fefd32c08b68e3a6cbccf2523c312d Merge Hayk Wave 0 learning registry
7aede8caddd4c3312f850cf5b3a537815bafbc9c fix: add optional LAN development mode
ab5055df609c45a18a806b36179192b46fc42d00 fix: harden foundation HTTP and production defaults
22ad389a836fbd19fd817949a3343f04c18d4b15 test: add foundation smoke tests
3a12402aa7e1b074cc8df7333e2a6acced87262c ci: add frontend and backend checks
3dd86f6526239e1930f6d1865478539ce0bf2574 docs: unify learning and API contracts
8f87e6567179e22d9eec992afc4a17be47910182 docs: synchronize Wave 0 architecture
658e1f78f2d084e82412cbc888ef957bd1a5cf20 docs: finalize Wave 0 integration report
460830581f2ac47804cd2f4c6b3fd87d69418bf4 Merge Wave 0 finalization, contracts and foundation checks
bf2ae3c897fbf28b767efb67567f87532b79caed Merge Wave 0 integration milestone into main
```

Полный окончательный список, включая этот отчёт и main merge:
`git log ffba63a..origin/main --reverse --format="%H %an %s"`.
Ветки участников сохраняются. Remote refs и достижимость трёх оригинальных
commits обязательно проверяются после финальной интеграции.

## English status

Wave 0 is complete as an integration milestone: PR #13 merged dev into main
after successful checks; all original contributor commits are reachable and
the content trees matched. Follow-up documentation PRs record this observed
result. No learning runtime or public release is claimed. Physical mobile and
browser checks remain explicitly open; branch protection is optional.

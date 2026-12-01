# Wave 2 — итоговое состояние

Дата: 01.12.2026. Исходная база `main=dev=66da361`; интеграционная работа находится в `feat/count-code-editor` ([PR #25](https://github.com/artushbagratunyan/easy-learn/pull/25)). **Wave 2 не закрыта.**

1. **Artush:** сохранён исходный коммит `aa7972e`; отдельный fix commit `796e705` находится в его ветке и [PR #27](https://github.com/artushbagratunyan/easy-learn/pull/27). HTML5 validator и API прошли существующие тесты. Исправлены некорректный Content-Length, неограниченный retry rate limit и адресная обратная связь по списку. 20 конкурентных HTTP-проверок прошли; публичная SQLite нагрузка требует отдельной проверки.
2. **Hayk:** сохранены коммиты `f74d2ad`, `1a2eaf1` и [PR #26](https://github.com/artushbagratunyan/easy-learn/pull/26). Учебный результат и два сценария обратной связи добавлены в каноническую спецификацию; миссия, starter code, три подсказки и реестр 29 миссий сохранены.
3. **COUnT:** добавлены редактор, безопасно формируемый preview, CSRF-клиент проверки, состояния ошибок, отмена устаревших запросов и ограничения fixture-режима. Модули и границы описаны в [frontend report](wave-2-frontend-report.md).
4. **Тесты:** 49 frontend, 36 Django, production build, system/migration check, migrate/seed, live HTTP через Vite proxy (включая 20 конкурентных проверок), npm audit и pip-audit локального окружения — PASS. GitHub Actions [Foundation CI run #39](https://github.com/artushbagratunyan/easy-learn/actions/runs/46704532024) для PR #25 — success. CI PR #26/#27 проверяется отдельно.
5. **Security:** см. [review](security/wave-2-review.md). Подтверждённых неисправленных Critical/High в статическом и API-аудите нет; браузерная изоляция остаётся BLOCKED, поэтому полный security gate не пройден.
6. **Ручная приёмка:** PENDING. Шаги — в [manual acceptance](wave-2-manual-acceptance.md). Данных Chrome/Firefox/Edge/устройств нет.
7. **GitHub:** connector вернул 403 `Resource not accessible by integration` на запись; PR #25/#26/#27 созданы через существующий Git credential helper без раскрытия токена. Ветки участников не переписаны. Интеграция в dev и синхронизация main/dev ещё не завершены. Не выполнять merge в main до закрытия обязательных gates или явного решения COUnT о допустимом переносе.

Блокеры: фактическая браузерная проверка preview и сетевой изоляции; ручная приёмка; завершение CI и review для отдельных PR. Wave 3 не начиналась.

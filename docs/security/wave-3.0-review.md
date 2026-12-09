# Wave 3.0 — security regression review

09.12.2026. COUnT. Review собственной реализации и автоматические проверки;
независимое ревью участника и физическая приёмка остаются отдельными gates.

Финальный review при закрытии Wave 3.0 (09.12.2026): diff к актуальной dev
просмотрен, блокирующих замечаний не выявлено; CSP/sandbox/escaping/CSRF/Origin,
server-only checking, input limits и PQS-02 сохранены. COUnT отдельно подтвердил
визуальную приёмку интерфейса без блокирующих замечаний. Это не независимое
security review, не прохождение абсолютным новичком и не физическая QA.
В закрывающем коммите меняются только документы; одобренный код не изменяется.

Новые точки изменения: parseFragment p/div, explicit validator registry,
content_version в каталоге/check, контролируемая management-команда upgrade,
client capability/preview profile и постепенные подсказки. Learner код не
сохраняется, не выполняется, не попадает в доверенный DOM и не загружает ресурсы.

Сервер: html5lib 1.1 strict, только p/div без атрибутов, 128 вставок и глубина
openElements <5, лимиты 32768/65536 UTF-8 bytes. Корректность проверяется по DOM,
текст нормализуется. Открытый p без закрытия намеренно не принят в учебной рубрике.
Неподдерживаемая версия/ID/type не получает validator; private rules не сериализуются.
Явная неправильная версия запроса даёт 409, ответ всегда содержит текущую версию.
Старый unversioned check допустим только как анонимная обратная связь без прогресса;
текущий frontend всегда использует version. Будущий Attempt обязан требовать версию.

Preview: новый профиль first_words разрешает только p/div, без атрибутов.
Неизвестный профиль не выпускает learner теги. Пустой iframe sandbox, no-referrer,
прежние CSP script/connect/img/frame/form/base запреты и escaped text сохранены.
HtmlPreview не устанавливает success; React сцена получает успех только из
проверенного ответа своего ID/version и неизменённого code. Edit/undo отменяет
старый request и не восстанавливает зачёт.

Upgrade: миграция 0003 добавляет version=1 без переписывания контента.
update_learning_content требует from-version=1, точную baseline старого
опубликованного пути и пустые private rules/связи. Транзакция/row lock, полный
отказ на несовпадение, dry-run rollback. Намеренно скрытую миссию не публикует.
Локальная пользовательская БД не изменялась; operational backup обязателен
перед применением к реальным данным. Прогресс этой волной не реализуется.

PASS: frontend tests/build, Django tests (включая retention/гонки/fail-closed/
ротацию из PQS-02), system check, migration drift, production settings check,
npm/PyPI+OSV audits, реальная миграция старой схемы и content upgrade в одноразовой
БД. Точные количества и evidence — в [финальном отчёте](../wave-3.0-final-report.md).

PASS Chromium: opaque origin, parent DOM/cookie/storage isolation, отсутствие
внешних загрузок/исполнения, popup/form/top navigation, CSRF/foreign Origin,
опасный feedback как текст, stale/canceled reply, 403/409/413/429/network,
fixture check disabled; p/div с event attributes, script/iframe/SVG/MathML/
внешними ресурсами, нарушенной вложенностью и чрезмерной сложностью отклонены
серверными regression tests. HTTP concurrency fail-closed: 200 или 429.

Locks/versions зависимостей, native Django crypto, Origin proxy logic, rate
limiter/retention, Actions pins/permissions и secret management не ослаблены.
В CI добавлен только запуск disposable upgrade check. Artwork/fonts/licenses
не менялись, оригинальная Figma auth/rewards/runner logic не импортировалась.

NOT RUN: физические устройства, настоящая экранная клавиатура, Edge/Firefox,
ручное прохождение абсолютным новичком, независимое командное security review.
BLOCKED до deployment evidence: TLS/proxy, retention supervisor, Windows ACL,
backup/restore и production нагрузка. Эти границы не закрываются headless gate.

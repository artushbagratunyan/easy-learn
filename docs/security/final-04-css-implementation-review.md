# FINAL-04B — CSS implementation self-review

Авторизация: полный пакет HEAD16aa445 APPROVED COUnT. Реализация сохраняет
[утверждённый threat model](final-04-css-threat-model.md); это self-review,
не независимый pentest, human acceptance или release approval.
[Report/evidence](../final-sprint/13-css-kingdom-implementation.md).

## Проверенные границы

- tinycss21.5.1 и CSS Tree3.2.1 независимо разбирают только данные. До AST
  linear preflight32KiB/depth4/comments2KiB/token2048/scalar8chars; unknown,
  unclosed, Raw/recovery, duplicate, important, escape и URL/function restrictions
  fail closed. Numeric/exponent bounds предшествуют library conversion, Regex
  используется лишь для ограниченного primitive number/HEX, не stylesheet.
- Exact selectors, allowed declarations и finite canonical values выбираются
  fixed id/version. Media07 — одна max-width600 ветвь после base. Никаких
  DB-selected callbacks, execution, server browser/layout или resource fetch.
- Server canonical IR сравнивается с утверждённым target; клиент не присылает IR,
  pixels/passed/owner/geometry. Existing Attempt transaction, CSRF/Origin, version,
  lock, owner scope, native limiter, digest/replay/Completion handler unchanged.
- Client parseCssIR возвращает complete finite data/null и никогда Completion.
  Manifest frozen, выбран из known pairs. Builder revalidates full IR keys,
  enum domains, media shape и theme; не берёт raw source или AST.serialize().
- Immutable stylesheet bytes/native SHA-256 + fixed hash-only CSP, fixed HTML
  и enum indices. No learner style/cssText/insertRule/innerHTML/global style.
  Только существующие trusted layout numbers/presets приложения. В iframe нет
  script, active links, forms, assets, remote fonts, callbacks или message bridge.
- Empty sandbox и no-referrer; script/resource/style-attr None. Старый HTML CSP
  и CSS01 preview/validator/payload/version не менялись. Новый profile не
  применяется к неподдержанному check_type/id/version и не расширяет intro путь.
- Ошибка native checksum/нет Web Crypto — placeholder, не fallback. HTTPS/localhost
  условие явно показано. Effective inherited parent/child policies тестируются;
  parent hash не отменяет HTML child style-none. Unhashed style может быть
  вставлен только privileged test harness; CSP не даёт ему применяться/загружать URL.
- Publisher atomic/dry-run, exact CSS01 baseline/lesson/rules/relations guards,
  rollback missing-last-validator/drift, no overwrite. Старые commands узнают
  только exact approved extended CSS lesson. Existing PK/version/Attempt/
  Completion/replay rows сохраняются; публичный каталог действительно16 после pub.

## Source privacy, открытые эталоны и supply chain

Raw source остаётся в памяти редактора/запроса, в сервере только прежние
digest/fingerprint/provenance. Fixed feedback не содержит token/source repr.
Synthetic sentinel проверяется в disposable DB/WAL/logs. API не получает новые
developer fields. **Rubrics и reference публичного repo не секретны**, независимо
от `private_criteria` имени. API/bundle minimization не обеспечивает anti-cheat
или самостоятельность решения. Серверные ownership/version/security свойства
не зависят от скрытого ответа.

Hash-pinned tinycss2 wheel/BSD3, exact CSS Tree/MIT и mdn-data/CC0 npm integrity;
остальные lock versions сохранены. source-map-js/BSD3 license также сохранена.
Installed Python/OSV и npm audits не нашли известных advisories на момент проверки;
это snapshot, не гарантия отсутствия будущих уязвимостей. Никаких новых
криптопротоколов, функций аккаунтов или инфраструктурных настроек.

## Evidence и пределы

106 Django tests,74 frontend tests/build;768 goldenvectors включая все105 IR
состояний и утверждённые positive/negative/adversarial inputs;2568 actual
server/client differential comparisons. Изолированные старые concurrency/
retention/fail-closed/backup-restore/native-key-rotation проверки сохраняются.
Новый full browser/API phase и final hosted CI фиксируются в report13/handoff
на фактическом HEAD, а не выводятся из старого architecture probe.

Нет выявленного нового открытого Critical/High в этом scoped self-review.
Manual PC/physical Android **NOT RUN (owner-deferred)**. Independent security,
full a11y/pedagogy и production TLS/CSP/ACL/scheduler/backups/load evidence не
закрыты этой формулировкой. Никакого автоматического merge/release/deployment.

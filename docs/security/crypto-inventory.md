# Easy-Learn — Cryptographic Bill of Materials

Дата: 03.12.2026. Основание: PQS-01, commit
`d47e2c77f2b86b1af249aadda05c944718b7ea21`; обновлено PQS-02.
Область: исходники, локальные dependencies, CI. Это не live production attestation.

## Активные механизмы

| Компонент | Алгоритм / назначение | Доказательство / предел |
| --- | --- | --- |
| Django 5.2.19 Signer / DB sessions | HMAC-SHA-256, integrity | django/core/signing.py; DB session JSON подписан, не зашифрован |
| Django auth | PBKDF2-HMAC-SHA-256, 1 000 000 iterations | Основной default hasher; алгоритмы существующих записей БД не читались |
| Django session auth hash | HMAC-SHA-256 | django/contrib/auth/base_user.py |
| Session ID / CSRF | secrets-backed CSPRNG, masked CSRF token | Штатные Django crypto/csrf/session implementations; не custom cipher |
| Production SECRET_KEY | secrets.token_urlsafe(64) для нового ключа | tools/generate_django_secret.py; реальные ключи не создавались/не менялись |
| Rotation | SECRET_KEY_FALLBACKS | Проверена совместимость существующей авторизованной DB session и retirement |
| Python packages | SHA-256 universal wheel integrity | backend/requirements.lock; pip hash mode, wheel-only |
| npm packages | SHA-512 integrity | 121 entries с integrity в package-lock v3; не доказательство авторства |
| GitHub Actions | Полные commit SHA | .github/workflows/ci.yml; минимальный contents:read, без shared caches |
| SQLite | App encryption отсутствует | Disk encryption, WAL/backups и ACL требуют внешней проверки |

## Присутствие не означает использование

- PBKDF2-SHA-1 включён в Django defaults как альтернативный verifier; наличие
  соответствующих password records неизвестно. Это не SHA-1 сертификат/подпись.
- MD5 hasher доступен в Django, но в default PASSWORD_HASHERS не включён.
- SHA-1 в Vite используется для WebSocket handshake/ETag; в react-refresh/tooling —
  служебные хеши. Это не шифрование пользовательских данных.
- MD5 в React SSR — component path hashing; app использует client createRoot,
  SSR задействован тестами.
- AES-256-GCM в dotenv vault внутри Vite доступен, но применение vault не настроено.
- HMAC-SHA-256 cookie/session helpers React Router присутствуют в library;
  приложение их не вызывает.
- RSA, ECC, ECDSA, ECDH, DH, X25519, Ed25519 в прикладном коде не найдены.
  Они могут использоваться TLS/SSH/CA за пределами репозитория.
- ML-KEM/ML-DSA и PQ-TLS не внедрены.

AES-128, HMAC и SHA-256 не объявляются автоматически уязвимыми из-за квантовой
угрозы. Основной PQ-переход касается public-key key establishment/signatures.

## Dependency closure

Runtime pins: Django 5.2.19, DRF 3.18.3, html5lib 1.1, asgiref 3.13.0,
sqlparse 0.6.1, six 1.17.0, webencodings 0.6.1; Windows также tzdata 2026.6.
Installer отдельно: pip 26.3. Версии PQS-01 сохранены, requirements.in задаёт
прямую policy, requirements.txt включает lock/hash mode.

Frontend lock: React/React DOM 19.3.1, React Router 7.18.7, Vite 7.3.8,
Playwright 1.65.1; транзитивно Rollup 4.68.9, esbuild 0.28.2, nanoid 3.3.20.
Frontend manifests/lock не изменялись PQS-02.

Локально: Python 3.14.5/OpenSSL 3.0.20; Node 24.14.1/OpenSSL 3.5.5.
Это не свидетельство выбранного TLS group в production.

Шрифты Manrope 400–800 и Space Grotesk 400–700 теперь локальные, с исходными
OFL-лицензиями и SHA-256 provenance в frontend/public/fonts/SOURCES.json.
Google Fonts/gstatic больше не являются runtime-зависимостью CSS.

## Внешние пробелы

Не проверены: hosting/CDN/reverse proxy, сертификаты/CA, origin TLS, KMS/HSM,
disk/database encryption, backups/snapshots, logging/APM, GitHub settings/runner
security и клиентская PQ-поддержка. Опубликованных приватных ключей в проверенных
проектных файлах PQS-01 не найдено; полная история Git на секреты не исследовалась.

## Источники

- https://docs.djangoproject.com/en/5.2/topics/signing/
- https://docs.djangoproject.com/en/5.2/topics/auth/passwords/
- https://docs.djangoproject.com/en/5.2/topics/http/sessions/
- https://docs.djangoproject.com/en/5.2/ref/csrf/
- https://pip.pypa.io/en/stable/topics/secure-installs/
- https://www.rfc-editor.org/rfc/rfc9958.html
- https://csrc.nist.gov/projects/post-quantum-cryptography/faqs

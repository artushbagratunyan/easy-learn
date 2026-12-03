# Easy-Learn — PQC roadmap

Дата: 03.12.2026. PQS-02 улучшает существующую безопасность; PQ-TLS не включён.
PQC readiness остаётся неподтверждённой до выбора production infrastructure.

## Нормативная основа

NIST FIPS 203 определяет ML-KEM для установления общего секрета; FIPS 204 —
ML-DSA для подписей. Они не заменяют password hashing или Django HMAC.
NIST IR 8547 (final, October 2026) предусматривает deprecated public-key algorithms
после 2030 и disallowed после 2035 в рамках NIST standards/guidelines.
Это не автоматически обязательные юридические сроки данного проекта.

Заявление АНБ от 02.12.2026 призывает NSS ускорять инвентаризацию, triage,
проверку поставщиков и миграцию. Принадлежность Easy-Learn к NSS не установлена.
Подробный связанный advisory PDF не удалось прочитать PQS-01; его положения
не выдаются за проверенные. CNSA compliance не заявляется.

## P0 — до публичного запуска

Владелец: эксплуатация и ответственный за release.
Выбрать edge/origin, проверить HTTPS, certificates, proxy trust, secrets,
storage/backups и включить контролируемый retention worker. Закрыть обязательные
browser/device checks и актуальные advisories. Критерий: реальные deployment
evidence, без открытых Critical/High; не только успешный локальный build.

## P1 — воспроизводимость и crypto agility

Владелец: backend/CI maintainer. PQS-02: точный wheel hash lock, immutable Actions,
browser gate, production settings checks, planned secret rotation, CBOM.
Критерий: CI всех jobs на PR и проверяемый rollback; внешний readiness review остаётся.

## P2 — staging hybrid TLS

Владелец: эксплуатация и security reviewer. После выбора infrastructure проверить
поддержку RFC 10024 X25519MLKEM768 на browser→edge и edge→origin. Сохранить
согласованный compatibility profile для legacy clients, учитывать classical fallback
как отсутствие PQ coverage. Для обязательной PQ-конфиденциальности — fail closed.
Не путать TLS cipher suite, key-exchange group и certificate signature.

Проверить большие ClientHello, HRR, middleboxes, latency/CPU/RAM, resumption,
HTTP/2 и HTTP/3 при использовании. Критерий: измеренный negotiated group,
canary и rollback; наличие OpenSSL 3.5 само по себе не доказательство handshake.
Классический сертификат при hybrid exchange не становится PQ-подписью.

## P3 — долгоживущие подписи и данные

Владелец: security/release maintainer. ML-DSA рассматривать для подписей artifacts,
если есть совместимые verifiers и долгий срок доверия. KMS/backups оценивать
вместе с key wrapping, а не только по AES длине. Сначала обновлять verifiers,
потом signers. Не создавать custom KEM, crypto protocol или шифрование БД ML-KEM.

## Harvest Now, Decrypt Later

Каталог публичен; чувствительность submitted code, admin traffic, будущих профилей
и прогресса оценивать отдельно по сроку конфиденциальности. Классический ECDHE
forward secrecy не устраняет будущую квантовую угрозу ECDH. PQ-защита нового TLS
не исправляет уже записанный трафик. HTTP/plain backups — непосредственный риск,
который нужно закрывать независимо от PQC. AES-128/HMAC/SHA-256 автоматически
не отклоняются; длина ключа, назначение, entropy и реализация проверяются отдельно.

## Источники

- https://csrc.nist.gov/pubs/fips/203/final
- https://csrc.nist.gov/pubs/fips/204/final
- https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf
- https://www.rfc-editor.org/rfc/rfc10024.html
- https://www.rfc-editor.org/rfc/rfc9958.html
- https://docs.openssl.org/3.5/man3/SSL_CTX_set1_curves/
- https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/

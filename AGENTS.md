# Easy-Learn — repository instructions

Applies to the whole repository. Read README.md, SECURITY.md and the current
docs/security reports before changing security boundaries.

- Preserve React/Vite JavaScript + Django/DRF architecture and contributor ownership.
- Work on a feature branch from current dev. Never discard unrelated edits.
- Do not merge dev/main or publish a release without explicit user authorization.
- Keep preview sandbox empty, strict CSP, escaped content, CSRF and Origin validation.
- Never execute learner Python/JS in Django or trusted DOM.
- Keep native Django crypto; no custom protocols or PQ-TLS before infrastructure review.
- Never print secrets, read private learner records unnecessarily, or commit databases.
- Use Python 3.14 and backend/requirements.txt (hash-checked runtime lock).
- Use npm ci with frontend/package-lock.json; do not mass-update dependencies.
- Use disposable DBs for browser tests via tools/run_security_gate.py.
- Required checks: frontend tests/build/audit; Django tests/check/migration drift;
  tools/check_production.py; dependency audit; Chromium security + Wave 2.1 gates.
- Test retention boundaries, concurrency/fail-closed behavior and planned key rotation.
- Report PASS/FAIL/BLOCKED/NOT RUN truthfully. Headless tests do not prove physical QA.
- Retention worker scheduling, backups, real TLS and Windows ACLs need deployment evidence.
- Preserve artwork, visual design, licenses and existing report history.

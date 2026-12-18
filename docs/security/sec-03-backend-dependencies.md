# SEC-03 — Django security dependency recovery (remote reconstruction)

Date: 2026-12-18
Base branch: `dev`
Recovery branch: `fix/sec-03-backend-dependencies-recovered`

## Context and root cause

On 2026-12-18, the Easy-Learn `Foundation CI` Backend job failed at `python ../tools/audit_python.py` after successful hash-based dependency installation and `pip check`. The installed Django version was locked at **5.2.19**, which the audit reported as affected by seven GitHub Security Advisories:

- GHSA-2q44-jvmf-fqjp
- GHSA-6v66-qxmf-99r3
- GHSA-863v-qwvv-xg3r
- GHSA-c7wh-8726-4mmj
- GHSA-fh3p-824r-m74q
- GHSA-hp5x-9rj6-742r
- GHSA-q4vj-h54x-h77f

Evidence: [failed workflow run](https://github.com/artushbagratunyan/easy-learn/actions/runs/50311911349) and [official Django 5.2.20 security release](https://www.djangoproject.com/weblog/2026/dec/02/security-releases/).

## Fix

- `backend/requirements.in`: raise minimum supported Django version from `>=5.2` to `>=5.2.20`, preserving `<6.0`.
- `backend/requirements.lock`: pin `Django==5.2.20`, replacing the 5.2.19 wheel hash with the **official PyPI wheel SHA-256**:
  `3b06f7a4843dea6bc14e33daf2044a40dc6df8c2105765ea03a29c64b61be0e0`.

Source: https://pypi.org/project/Django/5.2.20/ (wheel artifact, not the source tarball). All other dependency pins and hashes are unchanged.

## Verification and limits

A separate local Codex session on another PC previously reported passing 61 backend tests, 54 frontend tests and Chromium gates on the equivalent Django upgrade. Its local commit `a9be60109024d46cec866b0b0511b79237397199` was **never pushed**, and the original workspace is no longer accessible. This recovered patch is independently reconstructed from `origin/dev` and the official package metadata; **the prior local verification cannot be attributed to this new commit**.

**Not yet independently verified for this recovered commit:** hash-checked installation on GitHub runners, Django security audit, all backend tests, Linux compatibility, and full hosted CI.

Do not merge this PR unless the new PR's GitHub Actions checks finish successfully and the diff is reviewed. No migrations, production credentials, or application data changed. `main` must remain untouched until an authorized integration decision.

## Expected checks

From `backend/`, use the project's pinned runtime and CI dependencies:
- `python -m pip check`
- `python ../tools/audit_python.py`
- `python manage.py check`
- `python manage.py makemigrations --check --dry-run`
- `python manage.py test`
- `python ../tools/check_learning_upgrade.py`
- `python ../tools/check_production.py`

Check `.github/workflows/ci.yml` for the authoritative full Linux CI jobs.

## Historical ownership

This remotely reconstructed SEC-03 patch is separate from the original local Codex commit and does not claim to reproduce its original report byte-for-byte.

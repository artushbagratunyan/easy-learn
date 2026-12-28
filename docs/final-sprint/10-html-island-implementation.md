# FINAL-03 — HTML-04 implementation and acceptance

## Scope and decisions

Work continues only on the existing `feature/final-sprint-03` / Draft PR #42,
starting at `4407c6b6afca95a4af0137677252c5548b428520`. FINAL-02 was already
integrated in dev at `7b5156ab328ebba12dcff6ddff49e5c18bcf5498`.
Validated implementation/tooling SHA: `4768e1597bc9a262240452f61094533c2d214cc7`.
Subsequent delivery commit contains only this report/readiness/approval-status
documentation; exact delivery HEAD is available in PR #42 and `git rev-parse HEAD`.
No branches/PRs are created, no merge/deployment/release is authorized here.

**HTML Island: 4/7. Total implemented/published in disposable runtime: 7/29.**
HTML-04/v1 follows the approved [C-03 specification](07-html-04-specification.md).
COUnT explicitly declined the [05–07 package](../learning/final-03/html-05-07-approval.md):
«Пока не утверждаю; завершить HTML-04». Those missions have no validator,
capability or publication. Their detailed proposal remains for a future decision.
The full 29/29 target (C-04 variant A) is unchanged.

## Delivered

- Exact public payload/theory/starter/three hints/feedback criteria in
  `docs/learning/final-03/html-04-v1.json`; lesson chapter appended to HTML foundations.
- Scoped HTML5 tokenizer + strict parser, explicit closures, void img, exact
  shape h1/a/img, exact entity-decoded href/src, NFC/whitespace text and alt.
  Unknown/duplicate attributes, active HTML, URL variants, oversized input and
  browser-repair syntax are rejected. No execution, fetching or parser global changes.
- Registry `(html-04, 1)` and existing dependency html-03; prior mission IDs,
  content versions, grading and progression remain unchanged.
- Atomic `publish_html04`, `--dry-run`, repeatable seed/publication, rejection
  of baseline/relationship/rule drift. Existing lesson chapters are preserved.
- Isolated schematic preview outside the unchanged empty-sandbox iframe.
  A bounded data lexer returns only a fixed developer model. Learner a/img
  never become iframe elements or trusted DOM/URL sinks. Server verdict alone
  completes the mission. Wrong/incomplete source shows an honest placeholder.
- Approved original SVG and CC0 sidecar under frontend/public/learning-assets/html-04.
  SHA-256 `0e7633e8a01cdab826e1c8272d301c9a7da532c674c84f1369490cf2af117aa4`;
  scoped LF attributes preserve exact bytes on Windows. No CSP relaxation.
- Old six-mission browser gates run first; only afterwards the disposable DB
  publishes HTML-04 and runs a separate seven-mission phase. Production rate
  limits are unchanged; resets apply solely to owned disposable test state.

## Verification

- Backend: **92 tests PASS**, including seven new HTML-04 tests; 53 corpus
  cases cover P01–P06/N01–N16. N17 exercises real CSRF/session/owner/locked403,
  forged result400, stale409, missing CSRF/foreign Origin403, replay/conflict,
  immutable Completion, 413 and 429 without accidental Attempt writes.
- Frontend: **66 tests PASS**, including three new HTML-04 tests; production
  build PASS. Fixed asset bytes/license/inert features and shared corpus tested.
- Django system check, no migration drift, production-check harness,
  disposable legacy upgrade/publication/retention checks PASS.
- npm audit and installed Python dependency checks: no known vulnerabilities
  reported at the current check; this is a snapshot, not a security guarantee.
- Full local gate `python tools/run_security_gate.py --final-sprint --pilot --html04`:
  **PASS**, exit 0, including existing three/six-mission gates and HTTP
  concurrency, retention, synthetic backup/restore and source-privacy checks.
- New HTML-04 live browser phase: **Chrome 159.0.8154.113, Firefox 159.0,
  Edge 159.0.4402.78 — PASS**. Locked/unlock, starter/three hints, all 53 preview
  cases with no external requests/popups, unchanged CSP/sandbox, real server
  success, lost response/exact retry/replay, stale409, four HTML completions,
  seven catalog entries, asset MIME/hash and reload all verified. Both themes,
  1366/390/320px widths, reduced motion and keyboard smoke PASS. Desktop/mobile
  screenshots inspected; full-page offscreen iframe painting is not a physical
  device test. Local evidence: ignored `.wave30-qa/final03/*-html04.json`, PNGs,
  `gate.log`, `django.log`, `frontend.log`.
- Ownership/forged-field regression was extended after the full Django suite;
  targeted HTML-04 suite rerun: **7/7 PASS**. Frontend tests/build rerun after
  numeric-entity hardening: **66/66 PASS**, build PASS.
- Hosted CI is verified separately on the pushed delivery HEAD; local success
  does not assert hosted success. See current PR #42 checks and handoff summary.

## Manual pilot and preservation

The existing FINAL-02 pilot database/key/Completion are not migrated, cleared,
reseeded or replaced by this task. Its old launcher was stopped through its
scoped stop request, without terminating unrelated processes.

From repository root, after committing runtime changes:

```powershell
.\.venv\Scripts\python.exe tools/run_pilot.py --html04
# Optional trusted adapter, no firewall/profile changes:
.\.venv\Scripts\python.exe tools/run_pilot.py --html04 --lan-host 192.168.11.53
# Stop only this separate pilot:
.\.venv\Scripts\python.exe tools/run_pilot.py --html04 --stop
```

This explicit flag selects **new** `.wave30-qa/final03/human`, leaving the
default `.wave30-qa/final02/human` untouched. Keys/DBs/logs are ignored local data.
The launcher checks source SHA, exclusive ports, health and all seven versions.
No automatic upgrade of an unknown deployed database is claimed.

**New independent PC/physical Android acceptance: NOT RUN.** The older COUnT
report (Windows 11 Firefox; POCO X6 Pro / HyperOS 3 / Firefox, unknown browser
and base Android versions) covers six missions on the FINAL-02 source only.
Viewport emulation is not evidence for a physical keyboard/device.

Manual scenario: new/returning guest, locked04 before03, finish01–03, read04
theory/starter/hints, wrong/correct URL and alt, safe map and fixed world link,
server success/reload, offline + same-attempt retry, both themes, keyboard,
scrolling/check-button visibility on the physical device. Report browser/device
versions, source SHA, PASS/FAIL and defect steps; do not infer Android PASS.

## Remaining gates

HTML-05–07 require explicit approval before implementation. New human/device
acceptance and the current hosted CI must be distinguished from local technical
checks. PR #42 remains Draft; merge is exclusively COUnT's decision.

The next HTML step is approval of the existing exact 05–07 package, followed by
scoped validators/publication and real 7/7 HTML acceptance. CSS Kingdom comes
after that gate: retain CSS-01, specify CSS-02–07 (selectors, box model, layout,
responsive styling and final composition), exact public starter/theory/hints,
positive/negative rubrics and an isolated CSS preview threat model. Approve that
contract before coding; no eval, arbitrary style injection or new runtime is
authorized by this partial HTML delivery.

# FINAL-03 — HTML Island 7/7: implementation and technical acceptance

## Current scope and owner decisions

Continuation starts at `de390ca13f24faf2ca3ea2890f8824762b711496` on the existing
`feature/final-sprint-03`, Draft [PR #42](https://github.com/artushbagratunyan/easy-learn/pull/42).
COUnT explicitly approved the complete exact [HTML-05/06/07 v1 package](../learning/final-03/html-05-07-approval.md).
[Recorded decision](https://github.com/artushbagratunyan/easy-learn/pull/42#issuecomment-8148720762)
and direct instruction supersede the earlier deferral of implementation.
Manual PC and physical Android checks are deliberately **NOT RUN (owner-deferred)**.
Do not ask for them again in this phase; this status is never PASS. Earlier
six-mission human PASS does not cover the new missions.

Validated implementation/tooling SHA: `d35a89e19b74a9d2edb5207d83db85af861f4f50`.
The following delivery commit changes documentation only; its exact SHA and
hosted CI result are provided in the final handoff / current PR head.

**Implemented HTML Island: 7/7. Published disposable catalog: 10/29.**
The remaining 19 missions, accounts, claim, rewards and arbitrary runners are
outside this delivery. The approved full 29/29 release target remains unchanged.
No new PR, branch, merge, release, deployment or PR-organization changes.

## Delivered contracts and architecture

| Mission/version | Exact delivered contract | Validation and preview |
| --- | --- | --- |
| HTML-04/v1 | Existing accepted C-03 map/link | Preserved scoped validator, fixed CC0 asset and schematic |
| HTML-05/v1 | One div with h2 and two p, exact explorer card | Bounded strict fragment; grouping/text feedback; attribute-free div/h2/p iframe profile |
| HTML-06/v1 | header/main/footer with exact headings, three trails and goodbye | Bounded strict fragment; landmarks/text feedback; scoped semantic profile |
| HTML-07/v1 | Exact complete document: HTML5 doctype, html lang ru, head meta/title, body with areas/card/list/link/map | Separate strict document validator and typed document preview; syntax/document/landmarks/grouping/text/link/image/alt feedback |

All payloads include theory, starter, precise instructions, three progressive
hints, public criteria and lesson chapter. Public responses do not expose a
separate reference answer, private rubric or client-awarded Completion.
Reference corpus is developer-only test data. HTML-01–04 grading/versions are
unchanged. HTML-07 prerequisites remain all six prior HTML missions.

`publish_html_island --dry-run` validates the unchanged HTML-01–04 baseline,
all three approved payloads and existing relationships; rolls back all writes.
Real publication adds 05/06/07 and chapters atomically, rejects drift instead
of overwriting owner data, and preserves old PKs, progress and replay records.
Seed/Wave31/HTML04/intro/full publication can be repeated without truncating
chapters or replacing records. No schema migration is needed.

The React/Vite JavaScript + Django/DRF architecture and guest Attempt APIs are
unchanged. See [security review](../security/final-03-html-completion-review.md).
There is no DOMParser/innerHTML for the document source: a bounded lexer creates
a typed tree, then synthesizes only attribute-free body elements in the original
empty sandbox with the unchanged CSP. Head/title/doctype from learner source are
never executed. Learner a is reduced to text and img is omitted from iframe;
the map and world Link are separate fixed constants under the C-03 manifest.
An invalid/unsupported document shows an honest preview placeholder. Preview
is illustrative and cannot mark a mission complete.

## Automated verification

- Full Django suite: **99/99 PASS**. New scoped corpus: **111 cases** for 05–07,
  plus the existing **53 cases** for 04. Explicit wrapper/doctype/namespace,
  attribute order/case, entities/NFC/whitespace, nesting/count/byte bounds,
  duplicate attrs, forbidden active HTML and exact rubric checks included.
- New publication/progress tests: full rollback/dry-run/idempotence, baseline
  refusal, missing validator, exact public API payload, preservation of old
  Attempt/Completion IDs/data, real 01→07 unlock, stale409, forged owner400,
  same key/body replay200 versus changed body409, CSRF/foreign Origin403,
  source413, seven HTML completions and ten catalog entries. New suite rerun
  **7/7 PASS** after adding the final three corpus variants.
- Frontend: **69/69 PASS**, production build PASS. Three new tests cover all
  new public capabilities/versions, immutable Attempt bodies, typed document
  safety, all corpus preview outputs, inert URL/namespace/attribute handling
  and decoded text escaping. Targeted suite rerun **3/3 PASS** on 111 cases.
- Django check/migration drift PASS; production settings harness and disposable
  legacy-upgrade/publication checks PASS. Existing HSTS includeSubDomains/preload
  policy remains deferred to the actual deployment/domain review.
- npm audit: **0 known vulnerabilities**; pip check PASS; Python PyPI/OSV audit
  reported no known vulnerabilities in the locked installed dependencies.
  Locks and dependency versions unchanged; snapshot, not a blanket guarantee.
- Complete browser/security gate: **PASS**, exit 0, including all baseline and
  new phases. **Chrome 159.0.8154.113 / Firefox 159.0 / Edge 159.0.4402.78 — PASS**.
  Each new browser report confirms 111 cases, seven HTML completions and ten
  runtime entries; old completion state preserved. Parent access rejected;
  no active learner URLs, external requests, popups or downloads. Submitted
  document sentinel absent from disposable DB/WAL/server logs.
  Desktop and narrow-screen screenshots inspected; Firefox visibly renders
  the typed body. Chromium full-page captures can leave offscreen iframe
  compositing blank; frame DOM/content/isolation are independently asserted.
- Hosted CI: verify separately on exact pushed delivery HEAD; local PASS does
  not assert hosted PASS. Exact HEAD and CI URL are provided in the final handoff.

## Browser/security gate and environments

Command from root:

```powershell
.\.venv\Scripts\python.exe tools/run_security_gate.py --final-sprint --pilot --html-island
```

Stages preserve the original three-mission, six-mission, presentation and HTTP
concurrency/retention/synthetic backup-restore suites, then the seven-catalog
HTML-04 suite, then publish all HTML and run the ten-catalog suite. Every stage
uses an owned disposable DB/process window. Rate resets apply only to that
synthetic state; production limits, CSP, CSRF/Origin checks are not weakened.

New browser scenario covers locked07, actual 01→07 passage, rejected starters,
three hints each, 111 preview adversarial/positive cases, source privacy,
server-only success, lost response with exact retry body/key, replay and stale
version, old completion preservation, reload and fixed map/world route.
Long HTML-07 editor is exercised with keyboard, both themes, 1366×768,
390×844, 320×640 and 390×460 (keyboard-height simulation), no page overflow.
Iframe parent access, active learner URLs and unexpected network/popups/downloads
are checked. Emulation does not prove physical keyboard/device ergonomics.

Evidence is local ignored `.wave30-qa/final03/completion-gate.log`,
`completion-django.log`, `completion-frontend.log` and `completion/*` JSON/PNGs.
No real learner source/DB/key is committed. The submitted synthetic document
sentinel is checked against disposable SQLite/WAL/server logs.

## Data and manual disposition

Both previous pilot DB/key directories remain intact: FINAL-02 `final02/human`
and the HTML-04 `final03/human`. The old launcher was stopped by its own scoped
stop request to free the test port; no unrelated process was terminated.
No migration/reseed/cleanup of either human database is performed.
An explicit future `tools/run_pilot.py --html-island` chooses a **new**
`.wave30-qa/final03/full-html-human` runtime and checks all ten versions.
It is prepared for later use; human/device QA is **NOT RUN (owner-deferred)**.
This is not an invitation or requirement to repeat the manual pass now.

Full accessibility and beginner pedagogy review, independent review, real TLS,
production ACL/scheduler/backups/restore and release readiness remain separate
risks/gates. Owner-deferred manual QA does not close these or authorize release.

## Next scoped stage

Prepare the CSS Kingdom contract before implementation: preserve CSS-01 and its
Completion; define CSS-02–07 exact theory/starters/hints/reference/rubrics for
selectors, box model, layout, responsive composition and final integration.
Specify isolated CSS preview and adversarial URL/import/style-boundary tests;
reuse server Attempt/version/unlock contracts. Obtain approval of that exact
content/security contract. Do not start CSS implementation, arbitrary code
execution, new worlds, account/claim/rewards or deployment in this task.

---

The earlier partial-delivery report below is historical evidence only. Its
unapproved/missing 05–07 statements and manual-test requests are superseded by
the current owner decision and delivery status above.

# Historical delivery: HTML-04 only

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

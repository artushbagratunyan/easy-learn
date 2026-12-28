# FINAL-03 — HTML-05–07 security review

Implementation self-review, not an independent penetration test or release approval.
Owner approved the exact v1 packet and deferred current manual PC/physical
Android checks: **NOT RUN (owner-deferred)**. Evidence and exact delivery SHA:
[implementation report](../final-sprint/10-html-island-implementation.md) and PR #42.

## Boundaries reviewed

- Server: `html_completion_check.py` handles source as data only. 32 KiB input,
  ≤128 elements, fragment depth ≤4 / document depth ≤8; HTML5 tokenizer errors,
  unknown tokens/tags/attributes, duplicate attributes, namespaces, self-closing
  non-void elements and missing/mismatched explicit closures fail before grading.
  Strict HTML5 parsing rejects repairs; precise structures/text/decoded URLs are
  checked afterwards. A full document is mandatory for 07, with one nonlegacy
  HTML5 doctype, explicit html/head/body and exact head contents. No fetch/eval.
- Client: new document lexer never uses DOMParser or innerHTML. Bounded tree
  contains allowlisted tags/attributes with explicit parent relationships;
  serializer emits only constant attribute-free body tags and escaped text.
  Head/title/charset/doctype input is not serialized. a becomes text; img is
  omitted. Unsupported/malformed input fails closed to a static placeholder.
  Fragment05/06 reuse the existing scoped attribute-free scanner/escaping.
- Iframe: exact previous CSP string, including img/script/style/connect none,
  unchanged empty sandbox and no-referrer. No allow-scripts/same-origin/top-nav,
  popup/download/form privileges. Parent DOM and external network remain isolated.
- Trusted React DOM: only fixed developer-owned CC0 SVG and fixed React Link
  under C-03 are used. No learner href/src/style/HTML is applied. Alt is the
  approved constant; no new assets or licenses. Existing SVG SHA-256 retained.
- API/progress: existing server-owned guest/session, CSRF/Origin, UTF-8/body
  bounds, version/unlock, owner, idempotency, rates and atomic Attempt/Completion
  handler unchanged. Scoped registrations do not dynamically import DB rules.
  Source remains transient; only existing digest/fingerprint/provenance stored.
- Publication: full transaction includes all three missions/chapters. Dry-run,
  exception/missing validator/drift roll back; published old content, PKs,
  Completion and replay are not replaced. Older commands recognize only exact
  approved complete lesson, preventing truncation while still refusing edits.

## Evidence and limits

111 new positive/negative corpus cases, 53 previous HTML-04 cases; full Django
99 tests and frontend69 tests/build, audits and production/upgrade harnesses.
New API tests exercise the actual three endpoints, old progress preservation,
all-seven unlock/completion, replay/conflict/version and owner/CSRF/Origin/input
rejection. Browser harness includes adversarial typed documents, parent access,
no active learner a/img, no unexpected requests/popups/downloads, source-sentinel
absence from synthetic DB/logs, lost-response retry, themes/narrow layouts and
keyboard smoke. Existing concurrency/fail-closed/retention/rotation/backup-restore
tests continue to run on their owned synthetic state.

No newly identified Critical/High issue in this bounded implementation review.
That statement does not certify an entire production deployment. Final actual
browser/CI outcomes are recorded in the implementation handoff; physical QA,
full a11y/pedagogy, independent security review and infrastructure evidence are
not inferred from automated checks. Production limits or security headers are
not relaxed to make test suites pass. No schema/dependency/crypto changes.

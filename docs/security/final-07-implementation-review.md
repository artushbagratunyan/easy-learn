# FINAL-07B — scoped security review

Owner approved contract33 at e4cc25c / PR48 and authorised implementation and
automated acceptance. No production, hosting, domain or PostgreSQL work is in scope.
This document records implementation self-review; it is not independent review,
physical-device evidence or infrastructure acceptance.

The new trust boundary is a bounded JSON envelope containing four source strings.
It grants no execution capabilities. Existing HTML07/CSS07/JS07/Python07 validators
are called sequentially, unchanged, against the same approved rubrics. All four
must pass within500ms for a single final Attempt/Completion. JSON duplicate/extra
keys, nesting/nonstring values, empty parts and invalid Unicode fail closed.
Outer32KiB code /64KiB HTTP limits remain, with8KiB JS/Python caps inside the
aggregate. Existing parser/fuel/heap/fixture/output/time limits remain enabled.
The global clock is checked before each subcheck and after the last one: a slow
attempt cannot create Completion even if each part individually returned success.
This is bounded synchronous validation, not a new OS sandbox or preemptive timer.

| Threat | Implemented protection / acceptance |
| --- | --- |
| Mixing client success or old world completions into final success | All four source strings are validated in the same server request. World completions only unlock. Per-part negative tests; forged passed rejected. |
| Bypassing one of28 prerequisites | Existing recursive current-version progress graph, exact final registry prerequisites, actor lock before validation; each of28 missing individually is tested with all other completions present. |
| New host execution or common learner DOM | None. Four independent existing previews; no eval/exec/Function, import, subprocess learner source, raw DOM/CSSOM or message bridge. |
| Preview escape | Original empty HTML/CSS sandbox and CSP; virtual JS controls and bounded Python illustration. Live browser CSP/parent-access/network/popup/download checks. |
| Multiple completions / concurrency / lost response | Existing atomic Attempt/Completion uniqueness, SQLite writer lock, actor/version guard and exact idempotent replay. Browser deliberately loses successful response and retries identical body/key. |
| Source retention | Only digest and fixed safe feedback enter Attempt/replay; private trace and source remain absent from DB/logs. Disposable lab scans source sentinel. No new localStorage/IndexedDB/draft persistence. |
| Stale screen / expired or foreign identity | 29/29 screen requires fresh ready GET progress with all29 current completions and four7/7 worlds. Loading/error/foreign identity never authorises screen. Abort/generation guards invalidate pending edits/identity transitions. |
| Publication drift / partial catalog | Explicit opt-in atomic publisher, all28 current versions/validators required, exact final metadata/relationships/public payload, dry-run/rollback/repeat; old publishers and historical PK/version/progress retained. |
| New API exception to null lesson/track | Explicit final-01 only. Other28 keep prior schema and route guards. Final world_progress is track=null,total1,completed0|1,next=null; strict frontend case, not a new world. |

Existing CSRF/Origin, rate limits, guest expiry/retention, replay semantics,
ownership, dependency locks and CSP are unchanged. Replay returns a historical
response; only a new GET progress can authorise the current completion screen.
The repository is public: reference solutions and grading rubrics are not secrets
and their absence from catalog responses is payload minimisation, not anti-cheat.

Targeted tests cover malformed envelope, aggregate/part/body boundaries, deadlines,
four independent rubric failures, missing prerequisites/validator, publisher drift,
foreign actor, CSRF/Origin/version/forged fields, retry/replay and old progress.
Existing full regression covers retention, session/key rotation and concurrency.
Exact completed test counts and browser/CI evidence belong to report35.

No new dependency, interpreter, table, migration or resource increase. No
Critical/High issue identified in this scoped self-review; independent review,
full a11y/pedagogy and manual/physical QA remain separately reported. Production
security/infrastructure audit is deferred by the owner; no work on it is started.

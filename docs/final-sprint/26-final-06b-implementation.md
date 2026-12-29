# FINAL-06B — implementation handoff, acceptance incomplete

**Updated in the timed continuation:** see [report27](27-final-06b-timed-continuation.md). Native oracle and three-browser candidate UI gates now PASS. Resource acceptance remains incomplete. The table below is the historical initial handoff.

Owner approved FINAL-06B and the independent public8192/private trace65536 scope; see [approval25](25-final-06b-approval.md). No approved limits or contracts were relaxed.

Implemented candidate: independent Python AST and JavaScript/Lezer data interpreters; bounded typed collections, function scopes, shared fuel and fixture isolation; Python02–07 theory/tasks/hints/alternatives/server rubrics; interactive trace preview; transactional publisher and progress-preservation tests. Learner source is never passed to eval/exec or native Python execution.

**Default published runtime remains HTML7/CSS7/JS7/Python1 =22/29.** Candidate validators are deliberately absent from the public registry. The Python publisher fails before writes.28/29 was exercised only in disposable tests with an explicit test-only candidate registry; it is not accepted production runtime. Existing learner databases were not migrated or published into.

## Verification on this candidate

| Check | Result | Scope |
|---|---|---|
| Django suite | PASS128/128 | Old regression plus11 candidate tests |
| Frontend suite | PASS90/90 | Includes7 candidate tests |
| Frontend production build | PASS | Candidate preview lazy chunk |
| Independent model corpus | PASS1200/1200 | Exact output/trace/metrics and rubric labels |
| Parser conformance | PASS310/310 | Exact normalized AST data, no source execution |
| Pre-integration parser gates | PASS |11 boundary pairs,81 Node and51 Chrome measurements; MIT notices/integrity; audit0 known vulnerabilities |
|1024 total iterations, production clock | PASS3 samples |29.689–32.368ms after optimization; previous version exceeded50ms |
| Atomic publication/progress | PASS disposable tests | Rollback/drift, stable records, replay/409/ownership, C-02 dependencies; default publication blocked |
| Every independent N/N+1 / total memory / all fuel cases | INCOMPLETE | Sampled boundary does not prove full P-A acceptance |
| Trusted native Python oracle | NOT RUN | Differential equality alone does not establish native semantics |
| Full new Python security/browser gate | NOT RUN | Chrome/Firefox/Edge, both themes, responsive and keyboard acceptance outstanding |
| Physical/manual QA | NOT RUN | No device or manual acceptance claimed |

See [parser evidence](evidence/final06b-parser-gate.json), [scope decision](evidence/final06b-limit-scope.json), and [sampled performance evidence](evidence/final06b-runtime-resource-blocker.json). Local raw logs are under ignored .wave30-qa/final06b-*-delivery.log. Hosted CI for the final commit must be read from PR47; baseline CI does not replace the missing Python gates.

## Resume requirements

Complete independent N/N+1 coverage for every approved limit, including combined memory and temporary collection values, nested loops and total fuel; validate fixture domains and isolation; run trusted native oracle; complete new Python security and three-browser/theme/responsive/keyboard gates. Only after acceptance register candidate validators and permit publication. Do not raise limits to obtain green tests.

Current delivery is an explicitly incomplete draft, saved at the owner's request to finish the most important work with little session quota remaining. No merge, deployment, Release or FINAL-07. PR44–46 source branches unchanged.

# FINAL-06B — performance and memory gate continuation

Candidate publication remains closed. Default runtime22/29, Python1/7;28/29 is disposable lab only.

## Changes and evidence

Primitive calls now retain/check the exact same temporary roots without a generator context manager. Value/Collection use slots; Value metadata loops avoid transient tuples/generators. Heap reuses its roots list, and checks aggregate slots/bytes/memory once after its bounded read-only walk, before any model mutation/output allocation. All counters,50ms clock guard,8192fuel and exact source scenarios remain unchanged.

Snapshot/trace memory checks now explicitly root a returned collection after its function frame is popped. A near-cap regression proves this live value cannot escape combined accounting. The independent JS evaluator includes the same returned root. Exact1200corpus parity PASS after this correction.

New partial memory/security gate PASS: combined source+AST+heap+trace+audit N/N+1 in an accounting harness, trace byte aggregation, returned collection root, fixture alias graph and cross-run clone isolation, oversized/forbidden/surrogate source rejected before parser, host-capability/recursion/unbounded-source rejections, six trusted references with measured Python allocation max43556bytes (<8MiB). These harness checks do NOT establish every independent source boundary or worst-case allocation.

Exact resource source gate13pairs/26cases PASS locally, selected maximum29.706ms. Native oracle79fixtures PASS, parser310PASS. Final local full regression129Django/91frontend/build PASS before the returned-root correction; after that correction exact1200parity and targeted memory gate PASS.

A new unchanged8192fuel/832iterations production-clock benchmark initially passed30/30: p50=25.998ms,p95=29.884ms,max=31.334ms. A subsequent local repetition still hit the real50ms guard under load. **Performance stability is therefore NOT accepted.** The benchmark remains a strict hosted gate; no retry, allowance, lowered scenario, disabled clock or cap increase is used to get green. Existing recorded PASS sample is one run, not proof of stability.

New hosted Backend steps execute memory/security checks and30repetitions of the unchanged fuel boundary. Existing full browser regression remains enabled. The previous725e011 run had Frontend and browser-security SUCCESS, Backend resource FAIL. Only the next HEAD's own hosted result may be reported for it.

## Remaining blockers

Stable <=50ms parse+fixture performance on hosted CPU/load; independent source N/N+1 for all remaining quotas, including live objects/slots/bytes, wire/trace boundaries, combined memory; full worst-case allocation/distributions and final security acceptance. No claim of full FINAL-06B completion or runtime28/29. Physical/manual QA NOT RUN. No working DB publication/migration; no merge/deployment/Release/FINAL-07. PR44–46 source branches unchanged.

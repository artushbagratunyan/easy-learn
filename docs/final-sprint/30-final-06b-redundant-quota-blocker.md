# FINAL-06B — architectural acceptance blocker: redundant quotas

Historical status: **RESOLVED by explicit owner approval in [31](31-final-06b-quota-rule-approval.md)**. Original proof follows. This is a mathematical conflict in the requirement for every cap to have an independently reachable source-level N+1 while every other approved cap remains satisfied. It is not permission to raise limits, suppress guards or mark partial checks as complete.

Verified starting HEAD076529e0de75e15df9b3d72c556a2ad833d103c0 matches origin/feature/final-sprint-06. Working tree was clean. Hosted run52550277433 is SUCCESS3/3, including unchanged8192fuel30repetitions (p95=39.443ms,max=40.439ms), existing regression and candidate Chromium gate. Prior three-browser local acceptance and test counts remain as reported in27/29. No implementation was restarted.

##1. Per-string UTF-8 bytes512 versus scalars128

For every valid Unicode scalar c, UTF-8 length(c)<=4. Therefore for every string s satisfying scalar_count(s)<=128:

    utf8_bytes(s) <=4*scalar_count(s) <=4*128 =512

N is reachable:128supplementary-plane characters,512bytes. The developer proof runs an actual literal assignment through both independent models. The candidate513-byte literal has128four-byte scalars plus one ASCII scalar:129scalars. Both models reject at the approved128-scalar guard. No513-byte string with <=128valid scalars can exist. Reordering checks would merely change which redundant guard reports the error; it cannot produce an independent admissible513-byte case.

##2. Total attempt fuel131072 versus16fixtures ×8192fuel

For F<=16 and each completed fixture fuel_i<=8192:

    sum(fuel_i) <=F*8192 <=16*8192 =131072

N is reached by the unchanged trusted resource source at8192fuel in each of16fresh machines. Real50ms guards remain enabled, no native learner execution. Each machine captures its result before aggregate accounting, matching the grade accounting order. A131073total needs either a17thfixture or a fixture exceeding8192; either is already rejected. Thus a source/harness that exceeds only total fuel cannot exist. Published mission fixture lists/rubrics were not extended; this is a trusted developer resource harness only.

## Reproduction

    .venv/Scripts/python.exe tools/check_python_quota_reachability.py

[Machine-readable observations and proofs](evidence/final06b-quota-reachability-blocker.json). The script exits successfully when its assertions/proof match observations, but explicitly reports BLOCKED_INDEPENDENT_SOURCE_N_PLUS_ONE_UNREACHABLE. It is not an acceptance PASS and is not substituted for an approved gate. Direct guard unit N/N+1 tests already exist; those are not independent source-reachability evidence.

## Concrete clarification for owner review

For mathematically redundant caps only, the technically possible alternative is: keep the exact cap and every guard; provide (a) implication proof from stricter approved caps, (b) source/harness positive N where reachable, (c) direct guard N/N+1 unit test, and (d) actual source N+1 fail-closed rejection at the earlier applicable cap. Record the exact rejecting cap, without calling it independent source N+1.

**This alternative has NOT been approved or adopted.** It changes the acceptance-evidence rule, not resource values, contracts or rubrics. The owner must either approve this explicit exception/evidence rule or specify a different satisfiable criterion. Retaining the current all-cap independent-source rule means100% cannot honestly be certified. Other potentially redundant caps must then be classified using the same approved rule before acceptance.

## State and remaining work

Default runtime22/29, Python1/7. Candidate28/29 remains test-lab only; publisher stays closed. Remaining source boundary coverage, worst-case allocations and complete memory/security acceptance are not marked PASS. User progress/working learner DBs are untouched. No merge, deployment, Release or FINAL-07; PR44–46 source branches unchanged. Physical/manual QA NOT RUN. Effort estimate remains approximately85%; an estimate is not acceptance.

# FINAL-06B — approved redundant-quota acceptance rule

Owner explicitly replied in this session: **«Утверждаю это правило для доказанно избыточных квот»** to the concrete proposal in report30/PR47.

For a mathematically redundant quota, retain every numerical limit and guard and provide: implication proof from stricter approved limits; reachable source/harness N where it exists; direct guard N/N+1 tests on both independent implementations; actual source N+1 rejection naming the applicable guard. Do not label that source case as independent when another cap also excludes it. This clarification changes evidence requirements only; resource values, contracts and rubrics are unchanged.

Resolved examples: scalar count follows raw UTF-8 bytes; decimal digits follow integer magnitude; string bytes follow128Unicode scalars; acyclic call depth follows4general functions; attempt fuel follows16×8192; accepted public wire follows4096visible bytes plus bounded16×128stdout escaping and a fixed envelope. Complete executable index: tools/check_python_all_quotas.py and evidence/final06b-all-quotas.json. The wire proof explicitly states that8192is not reachable for an accepted snapshot under the tighter output/escaping rules. Its exact8193guard rejection is still exercised.

The prior report30 is historical evidence of why clarification was necessary, not a current request for approval. The ordinary nonredundant source boundaries must still be independently reached/rejected. Generic4-function resource fixtures are trusted harnesses, not a widening of published Python07's2-function profile or its fixture API.

All original constants remain:8192source/public snapshot bytes,65536private trace bytes,262144logical memory bytes,8192fixture fuel,50ms parse+fixture,500ms attempt. Trace remains absent from Attempt API/DB/server logs. Physical/manual QA remains NOT RUN; no merge/deployment/Release/FINAL-07 is authorised.

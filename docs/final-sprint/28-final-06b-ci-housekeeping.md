# FINAL-06B — five-minute CI housekeeping

Additional owner window:14:51:33–14:56:33UTC. No new learner functionality or publication.

Hosted run52544476642 on9618526: Frontend SUCCESS; Backend SUCCESS including129Django tests, parser310, differential1200, native oracle79fixtures and exact partial resource pairs. Existing full Chromium/security/HTML/CSS/JavaScript regression step also SUCCESS. The newly appended Python-lab step failed before startup with POSIX EADDRINUSE in the plain bind preflight after the preceding suite shut its servers down.

The preflight now uses SO_REUSEADDR on POSIX only, matching web-server rebind behaviour after TIME_WAIT. It still rejects any active listener; Windows retains exclusive/default bind semantics. No server is killed or reused; the gate still owns its temporary DB and its two child servers. Security assertions and all resource limits remain unchanged.

Added executable network tests: active listener rejection and free ephemeral port PASS on Windows; the real Linux TIME_WAIT reproduction is explicitly SKIPPED locally and runs in hosted Backend CI. It checks that a plain bind fails on the closed server connection while the revised preflight accepts it. Full local Chrome candidate lab rerun PASS:43fixtures and10theme/viewport/keyboard combinations, real API/progress/HTTP guards. Firefox/Edge previously PASS and their code paths were not changed by this POSIX-only fix.

Hosted CI for the next HEAD must finish independently; do not claim3/3 until it does. All remaining resource/memory/security acceptance from report27 is still open. Candidate publication stays blocked: default22/29, Python1/7;28/29 only in disposable lab. Manual/physical QA NOT RUN. Working learner DBs unchanged; no merge/deploy/release/FINAL-07.

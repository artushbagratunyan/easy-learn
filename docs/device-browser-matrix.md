# Device and browser evidence

## FINAL-02 — owner-reported human acceptance

Source: COUnT's direct reports in FINAL-02 and Final Review & Acceptance.
These are human reports, separate from the automated browser suite.

| Device / system | Browser | Result / scope |
| --- | --- | --- |
| PC, Windows 11 | Firefox, version not supplied | Reported PASS in FINAL-02; Windows build/viewport not supplied |
| Physical POCO X6 Pro, HyperOS 3 | Firefox, version not supplied; underlying Android version not supplied | Full reported PASS on 2026-12-28: six missions, both themes, navigation, reload/offline-retry, keyboard/scroll/check access; supplied source SHA 5346d56 |

See [acceptance report](final-sprint/05-pilot-acceptance.md) for the actual
scenario and provenance. No independent absolute-beginner/screen-reader review
is claimed. This phone report does not retest the historical iPhone or Android tablet.

## Wave 0–1 — historical evidence

Wave 1 decision, 30.11.2026 (COUnT): human browser acceptance is **DEFERRED**
to later waves, as are physical mobile checks. They remain mandatory before a
public stable release. Automated tests and Edge headless do not replace them.
The statuses below are observed states, not PASS results.

Source: [Artush's manual report](wave0-manual-test-report.md), **29.11.2026**.
Compiled by COUnT on 29.11.2026. No new physical tests are claimed here.

- **Windows 11 desktop — reported PASS:** Django and React startup, health,
  home and all four world pages. Browser/version per scenario was not recorded.
- **Chrome — NOT TESTED** individually. Available; version not supplied.
- **Firefox — NOT TESTED** individually. Available; version not supplied.
- **Edge — NOT TESTED** manually. Available; version not supplied. Edge headless evidence is recorded separately.
- **iPhone 16 Pro — BLOCKED:** site did not load over LAN. OS/browser versions
  and sole cause are unknown. A configuration correction does not close this test.
- **Android tablet — PENDING:** not tested; model, OS and browser unknown.

## Reproduction and evidence

Follow [local and LAN startup](../README.md). Keep Django at `127.0.0.1:8000`.
For each physical device use the PC's active private IPv4 address on port 5173,
then check `/`, `/worlds`, each `/worlds/{html,css,javascript,python}`, an unknown
world and an unknown route, and `/api/health/`. Refresh a nested route; check
keyboard access, scrolling, text scaling and horizontal overflow.

Record tester/date, exact device/OS/browser versions, URL and network setup,
steps, expected/actual result and supporting screenshot when useful. The health
response must be HTTP 200 with `{"status":"ok"}`. A failed request must include
the observed error; do not infer a device PASS from a build or a host-side HTTP test.

LAN listener/proxy verification by COUnT belongs in the final technical report.
It does not change the historical physical iPhone BLOCKED or Android tablet PENDING statuses.

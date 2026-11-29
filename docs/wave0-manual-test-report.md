# Easy Learn — Wave 0 Manual Test Report

**Tester:** Artush  
**Date:** 29.11.2026  
**Project:** Easy Learn  
**Wave:** 0

## Test Environment

- OS: Windows 11
- Desktop browsers available: Chrome, Firefox, Edge
- Mobile device: iPhone 16 Pro
- Tablet: Android

## Test Results

| Test | Status |
|---|---|
| Django backend startup | PASS |
| Django health endpoint | PASS |
| React frontend startup | PASS |
| Home page | PASS |
| HTML Island | PASS |
| CSS Kingdom | PASS |
| JavaScript City | PASS |
| Python Universe | PASS |
| Desktop functionality | PASS |
| iPhone testing | BLOCKED |
| Android tablet testing | PENDING |

## Known Issues

- The website could not be loaded on the iPhone through the local network.
- The cause of the connection issue has not been confirmed.
- Android tablet testing has not been performed yet.

## Conclusion

The frontend and backend successfully run in the local desktop environment. The Django health endpoint returns `status: ok`.

Mobile and tablet verification remains incomplete.

## COUnT review ? 29.11.2026

Original report by Artush, dated 29.11.2026, preserved above. Moved from the incorrectly named `wave0-api-proposal.md` in a separate correction commit. PASS entries are Artush's reported desktop results, not new tests by COUnT. Browser versions and the browser used for each scenario were not recorded. Chrome, Firefox and Edge are available; separate passes in each browser are not established.

The default Vite listener uses loopback. This prevents access from another device and is a confirmed configuration obstacle, but does not establish the sole cause of the original iPhone failure. iPhone remains BLOCKED and Android tablet remains PENDING until physical retesting.

For reproducible retesting use the LAN procedure in [README](../README.md): run Django on loopback, Vite with `npm run dev:lan`, and open the PC's private IPv4 address from the same trusted network. Record device/OS/browser versions, date, URL, each route, refresh, keyboard/scroll/overflow, health response, actual result and evidence. Never convert an unperformed check to PASS.

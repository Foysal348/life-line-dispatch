# Test Results

## Current checkpoint

Environment: Windows, Node.js 24.18.0, installed Chrome via Playwright, production Vite preview.

| Command / check | Actual result |
|---|---|
| `npm test` | 37/37 tests passed in 10 files |
| `npm run build` | TypeScript and Vite production build passed; PWA assets generated |
| `npm audit` | 0 vulnerabilities at last run |
| `npm run test:e2e` | 11/11 browser tests passed after both interrupted failures were fixed |
| Production map dimension check | Fixed from 790 x 0 px to 790 x 780 px at 1440 x 900 viewport |
| Production map after 15 seconds | Roads, population areas, boundaries, and six public-facility markers visibly rendered |
| Offline reload and dispatch recovery | Passed |
| Mobile Bengali and serious/critical axe checks | Passed at 375 x 667 before expanded responsive matrix |

## Resolved interrupted browser failures

1. Dry replay now uses a clear `Dry baseline` label; tests also assert a null flood flag and zero newly disconnected population.
2. Navigation buttons retain localized accessible names at icon-only breakpoints. The responsive test also uses a language-independent theme control locator.

The full 11-test browser suite passed at the recovery milestone. Branding, recovery, and visual suites subsequently passed 8/8 selected tests, including invalid imports, worker retry, repair undo/redo, API exclusion, preferences, and all-screen desktop/mobile captures. Final combined QA remains before release readiness.

## Read-only audit checks

| Check | Result |
|---|---|
| Lifeline entity counts | Verified against current public export |
| Seven district and per-upazila reachability totals | Independently reproduced exactly |
| Lemua corridor and five-step repair gains | Independently reproduced exactly |
| Life Link 20/31 historical road-model result | Reproduced for `dep_*`, any-piece rule |
| Life Link decoded road geometries | Exact match with Lifeline geometry export |
| Current operational accuracy | Not established |

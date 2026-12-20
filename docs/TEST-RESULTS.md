# Test Results

## Current checkpoint

Environment: Windows, Node.js 24.18.0, installed Chrome via Playwright, production Vite preview.

| Command / check | Actual result |
|---|---|
| `npm test` | 35/35 tests passed in 9 files |
| `npm run build` | TypeScript and Vite production build passed; PWA assets generated |
| `npm audit` | 0 vulnerabilities at last run |
| `npm run test:e2e` | 9/11 browser tests passed; 2 failures remain open |
| Production map dimension check | Fixed from 790 x 0 px to 790 x 780 px at 1440 x 900 viewport |
| Production map after 15 seconds | Roads, population areas, boundaries, and six public-facility markers visibly rendered |
| Offline reload and dispatch recovery | Passed |
| Mobile Bengali and serious/critical axe checks | Passed at 375 x 667 before expanded responsive matrix |

## Open browser failures at this checkpoint

1. `map-regression.spec.ts`: expected the text `Dry baseline`, but the current scenario label is `Dry — depth`. The scenario is dry and the flood flag is null; the naming/test contract needs reconciliation without weakening the calculation assertion.
2. `responsive.spec.ts`: timed out locating `Data quality` at a narrow viewport. The responsive accessible-name and navigation behavior needs correction.

These failures prevent release-readiness claims. The checkpoint is preserved for recovery, not presented as a finished release.

## Read-only audit checks

| Check | Result |
|---|---|
| Lifeline entity counts | Verified against current public export |
| Seven district and per-upazila reachability totals | Independently reproduced exactly |
| Lemua corridor and five-step repair gains | Independently reproduced exactly |
| Life Link 20/31 historical road-model result | Reproduced for `dep_*`, any-piece rule |
| Life Link decoded road geometries | Exact match with Lifeline geometry export |
| Current operational accuracy | Not established |

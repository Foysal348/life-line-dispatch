# Test Results

## Final verified checkpoint

Environment: Windows x64, Node.js 24.18.0, installed Chrome/Headless Chrome via Playwright, Vite production preview.

| Command / check | Actual result |
|---|---|
| `npm test` | 42/42 tests passed in 11 files |
| `npm run build` | TypeScript and Vite production build passed; PWA assets generated |
| `npm audit` | 0 vulnerabilities |
| `npm run test:e2e` | 28/28 browser tests passed in the final combined run |
| Production map dimensions | Restored from 790 x 0 px failure to 790 x 780 px at 1440 x 900 |
| Production map content | Roads, areas, boundaries, six facilities, and six upazila labels verified with feature counts and pixel diversity |
| Offline verification | Every core section, audit data, map content, dispatch recovery, snapshot export, and AI-disabled fallback passed offline |
| Snapshot recovery | Invalid relationships preserve state; valid import and explicit conflict cancellation pass |
| Worker recovery | Transient geographic-load failure recovers through Retry calculation |
| Responsive matrix | 320, 360, 375, 390, 412, 768, 850, 1024, 1366, 1440, and 1920 px passed |
| Localization | Catalog parity, ASCII-only storage, spelling, hardcoded-JSX scan, and desktop/mobile rendered checks passed |
| Accessibility | Serious/critical axe violations were removed in the tested overview; keyboard/focus and semantic controls are used throughout |
| Branding | All SVG/PNG assets, icon dimensions, pixel diversity, header, and service-worker references passed |
| Repair workflow | Apply, undo, redo, and snapshot consistency passed |

## Visual evidence

Representative reviewed images are committed in `docs/images/`:

- `desktop-overview.png`
- `desktop-dispatch.png`
- `desktop-infrastructure.png`
- `mobile-bengali-overview.png`

The visual suite also captures every major section in desktop English/light and mobile Bengali/dark modes. All six public facility points were independently found inside their expected upazila polygons.

## Resolved interrupted failures

1. Dry replay uses `Dry baseline`; tests assert null flood flag and zero newly disconnected population.
2. Icon-only navigation retains localized accessible names; the theme test uses a stable language-independent locator.

## Final functional QA additions

- Exact hospital unavailability totals match independent engine results for Sonagazi and Feni General.
- Local parsing extracts Sonagazi, bridge damage, 50 reported people, and boat assistance without default-area substitution.
- Manual, local-parser, and AI-assisted provenance remain distinct; human verification is recorded separately.
- Every initial incident has a recommendation or a specific unmet reason.
- New incidents and river observations survive immediate reloads; confirmed reset clears them.
- Scenario model/step history, sector search, marker propagation, fullscreen fallback, and clean-browser page-error checks pass.

## Scope of verification

Passing tests do not establish field accuracy, real-time operational readiness, or current road/hospital conditions. Runtime Fireworks inference was not tested because credentials were not supplied; its manual fallback and server failure handling were tested. External deployment has not occurred.

## Read-only audit checks

| Check | Result |
|---|---|
| Lifeline entity counts | Verified against current public export |
| Seven district and per-upazila reachability totals | Independently reproduced exactly |
| Lemua corridor and five-step repair gains | Independently reproduced exactly |
| Life Link 20/31 historical road-model result | Reproduced for `dep_*`, any-piece rule |
| Life Link decoded road geometries | Exact match with Lifeline geometry export |
| Current operational accuracy | Not established |

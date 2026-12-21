# Life Line Dispatch

![Life Line Dispatch rescue boat logo](public/brand/logo-horizontal.svg)

Life Line Dispatch is an offline-first disaster response decision-support application for Feni, Bangladesh. It helps coordinators review historical flood scenarios, identify communities requiring verification, coordinate limited resources, compare infrastructure repairs, and preserve operational state during connectivity outages.

The application is a functional human-reviewed coordination and simulation tool, not a field-certified navigation or autonomous rescue system. Current verification and remaining limitations are documented in `docs/TEST-RESULTS.md` and `docs/LIMITATIONS.md`.

## Application preview

![Desktop operational overview](docs/images/desktop-overview.png)

![Mobile Bengali dark overview](docs/images/mobile-bengali-overview.png)

## Project principles

- Deterministic local calculations and independently tested graph fixtures.
- Clear separation of historical observations, estimates, simulations, and AI drafts.
- Manual incident and dispatch workflows that do not depend on AI.
- No real emergency messages, patient identities, or unsupported safe-route claims.
- Bengali and English UI catalogs stored with ASCII Unicode escapes.
- Offline geographic data and operational recovery after prepared device setup.

## Development

Requirements: Node.js 22+ and Python 3.12+ only when regenerating the packaged data.

```bash
npm ci
npm run dev
```

Verification commands:

```bash
npm test
npm run build
npm run test:e2e
```

The current implementation and verification status is tracked in `docs/PROGRESS.md`; no feature is considered complete merely because it appears in the interface.

## Data

The historical Feni package is derived from owner-supplied prior prototype data with upstream OpenStreetMap, Kontur, UNOSAT, Copernicus, COD-AB, and DGHS sources. See `docs/DATA-SOURCES.md`, `docs/DATA-QUALITY.md`, and `ATTRIBUTIONS.md`. Datasets retain their own licenses.

To regenerate the package from the owner-supplied source:

```bash
python scripts/prepare_data.py --input "path/to/feni.json" --boundaries "path/to/upazilas.geojson"
```

## Documentation

- `docs/PROJECT-PLAN.md` — dependency-based delivery plan
- `docs/REQUIREMENTS.md` — complete feature checklist
- `docs/ARCHITECTURE.md` — system design and trade-offs
- `docs/ALGORITHMS.md` — graph, allocation, repair, coverage, and prioritization semantics
- `docs/VALIDATION.md` — correctness methodology
- `docs/TEST-RESULTS.md` — actual test outcomes
- `docs/BENCHMARKS.md` — measured performance only
- `docs/LIMITATIONS.md` — operational and data boundaries
- `docs/BUG-TRACKER.md` — issue-level root causes and verification
- `docs/DEPLOYMENT.md` — release checklist
- `docs/DEMO.md` — reproducible four-minute demonstration
- `docs/SUBMISSION-CHECKLIST.md` — repository and owner submission checklist
- `PRIOR-WORK.md` — previous prototype capabilities
- `AI-DISCLOSURE.md` — material AI assistance

## Competition boundary

Development uses OpenCode with Fireworks Nexus Kimi K3.1 Pro Ultra-fast. Earlier Codex planning assistance is disclosed. No deployment, external submission, fabricated usage evidence, or real-world impact claim is made.

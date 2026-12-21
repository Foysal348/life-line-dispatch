# Deployment and Release Readiness

External deployment has not been performed and requires separate authorization.

## Reproducible local production workflow

Requirements: Node.js 22 or newer. Python 3.12+ is needed only to regenerate the geographic package. Sharp is used only to regenerate brand PNGs.

```bash
npm ci
npm test
npm run build
npm run test:e2e
```

Playwright uses installed Chrome. The production preview listens on `127.0.0.1:4173` during browser tests.

## Static hosting

Publish `dist/` only after approval. All core map/data/engine assets are local. The optional `api/incident-intake` endpoint requires a compatible serverless host with server-only `FIREWORKS_API_KEY` and `FIREWORKS_MODEL` values. Without them, manual incident intake and all core workflows remain available.

## Readiness checklist

- [x] Existing Git history preserved; no nested repository.
- [x] Secrets, private evidence, and local OpenCode configuration excluded.
- [x] Data provenance, license concerns, and limitations documented.
- [x] Directed engine and reference/fixture tests present.
- [x] Production build and generated PWA verified.
- [x] Offline reload, all core sections, dispatch recovery, and data-quality access tested.
- [x] Responsive matrix, Bengali/English, light/dark, and accessibility smoke checks present.
- [x] Original branding and representative screenshots included.
- [x] Actual performance results recorded without hiding missed targets.
- [ ] External hosting smoke test after separate deployment authorization.
- [ ] Final competition submission; not authorized here.

## Operational boundary

This release is a decision-support and simulation application, not a certified emergency-navigation or autonomous dispatch service. A production operational deployment would additionally require authoritative current data, security review, access control, organizational procedures, and field validation.

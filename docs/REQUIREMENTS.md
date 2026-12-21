# Requirements and Feature Checklist

Status values: planned, in progress, verified, blocked. No item is verified without evidence in `TEST-RESULTS.md`.

## Functional checklist

| Area | Required capability | Status |
|---|---|---|
| Map | Local roads, bridges, population areas, facilities, boundaries, search, selection, layers, fullscreen | Verified |
| Access | Directed weighted graph, vehicle profiles, closures, alternatives, baseline/current/new/uncertain states | Verified |
| Hospitals | Operational, limited, overloaded, inaccessible, unavailable, unknown; source and timestamp | Verified |
| Communities | No SOS, stale contact, no assistance, conflicts, explanations, filters and map synchronization | Verified |
| Dispatch | Six resource types, capacity, approval, lifecycle, reassignment, cancellation, conflict prevention | Verified |
| Infrastructure | Critical roads, bridges, single and joint repair, sequence comparison, unique beneficiaries | Verified |
| Camps | Verified candidate state and incremental population coverage | Verified |
| Flood | Dry and 2024-inspired scenarios, replay, undo/redo, reset, saved scenarios, import/export | Verified |
| River data | Timestamped manual observations and explicit unavailable live-feed state | Verified |
| AI | Bengali/English/Banglish extraction, candidates, duplicates, contradictions, missing fields, summary | Verified |
| Manual fallback | Complete incident workflow without AI or network | Verified |
| Offline | Installable PWA, local data, local calculations, IndexedDB, offline dispatch and recovery | Verified |
| Snapshots | Versioned JSON, validation, conflict detection, no silent overwrite | Verified |
| Localization | Bengali and English using ASCII-only source catalogs | Verified |
| Reports | Print/PDF workflow, CSV, activity history, sources, limitations and follow-ups | Verified |
| Accessibility | Keyboard, mobile, text/icon status, light/dark, reduced motion | Verified |
| Data quality | Sources, freshness, coverage, anomalies and assumptions visible | Verified |

## Non-functional requirements

- Deterministic calculations for the same data and scenario revision.
- No patient identity, phone number, or sensitive personal location.
- No autonomous dispatch, real emergency messaging, or safe-boat claims.
- No unverified accuracy, live-data, partnership, or impact claims.
- Target initial readiness near 3 seconds and routine closure updates near 1 second on a documented reference device; actual results may differ.
- Core workflows function after prepared offline reload.
- Computation engines are independent of React and MapLibre.
- All visible controls perform a real action or are explicitly disabled with a reason.
- Production build, unit tests, browser tests, and offline tests are required before release readiness.

## Product boundaries

The application is a coordination and simulation tool, not a field-certified navigation system. Loss of motor-road access does not prove total isolation. Flood extent does not prove closure. Hospital reachability does not prove capacity. AI output does not change operational state without human confirmation.

# Requirements and Feature Checklist

Status values: planned, in progress, verified, blocked. No item is verified without evidence in `TEST-RESULTS.md`.

## Functional checklist

| Area | Required capability | Status |
|---|---|---|
| Map | Local roads, bridges, population areas, facilities, boundaries, search, selection, layers, fullscreen | In progress |
| Access | Directed weighted graph, vehicle profiles, closures, alternatives, baseline/current/new/uncertain states | Planned |
| Hospitals | Operational, limited, overloaded, inaccessible, unavailable, unknown; source and timestamp | Planned |
| Communities | No SOS, stale contact, no assistance, conflicts, explanations, filters and map synchronization | Planned |
| Dispatch | Six resource types, capacity, approval, lifecycle, reassignment, cancellation, conflict prevention | Planned |
| Infrastructure | Critical roads, bridges, single and joint repair, sequence comparison, unique beneficiaries | Planned |
| Camps | Verified candidate state and incremental population coverage | Planned |
| Flood | Dry and 2024-inspired scenarios, replay, undo/redo, reset, saved scenarios, import/export | Planned |
| River data | Timestamped manual observations and explicit unavailable live-feed state | Planned |
| AI | Bengali/English/Banglish extraction, candidates, duplicates, contradictions, missing fields, summary | Planned |
| Manual fallback | Complete incident workflow without AI or network | Planned |
| Offline | Installable PWA, local data, local calculations, IndexedDB, offline dispatch and recovery | Planned |
| Snapshots | Versioned JSON, validation, conflict detection, no silent overwrite | Planned |
| Localization | Bengali and English using ASCII-only source catalogs | Planned |
| Reports | Print/PDF workflow, CSV, activity history, sources, limitations and follow-ups | Planned |
| Accessibility | Keyboard, mobile, text/icon status, light/dark, reduced motion | Planned |
| Data quality | Sources, freshness, coverage, anomalies and assumptions visible | In progress |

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

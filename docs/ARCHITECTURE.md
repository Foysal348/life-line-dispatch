# Architecture

## System shape

Life Line Dispatch uses a local-first PWA with deterministic TypeScript engines and an optional server-side AI endpoint. The core application has no required external service.

```text
Local data package -> typed parser -> directed graph -> Web Worker analyses
                                      |                    |
                                      v                    v
                              scenario domain       accessible results
                                      |                    |
                                      v                    v
                              IndexedDB state <------ React application
                                      |
                                      v
                           snapshots / CSV / print reports

Optional: incident text -> server proxy -> Fireworks-hosted open-weight model
```

## Modules

- `src/data`: compact dataset parsing, provenance, and simulated operational overlays.
- `src/engines`: graph, accessibility, infrastructure, coverage, and allocation algorithms.
- `src/domain`: incidents, resources, hospitals, scenarios, and validation schemas.
- `src/workers`: typed worker requests and cancellable analysis jobs.
- `src/store`: UI state and operational state coordination.
- `src/components`: map, operational panels, forms, and reports.
- `api`: optional credential-protecting Fireworks inference proxy.

## State model

Reference data is immutable. A scenario contains reversible road and facility changes. Operational records use stable IDs and timestamped activity events. UI state is separate from persisted operational state. Snapshot imports are validated and previewed before replacing or merging state.

## Data preparation

Python standard-library tooling validates and transforms the supplied compact export into an ASCII-only local package. Additional GIS processing may use authoritative public sources after license verification. Raw data and generated packages have separate provenance records.

## Trade-offs

A static client is resilient and straightforward to host but is not a multi-user authoritative dispatch service. A Python preparation step adds a second development runtime but handles GIS data more reliably than browser-only tooling. Web Workers add message-passing complexity but keep graph analysis off the UI thread. Local JSON is adequate for the audited 19,004-road export; larger deployments may require tiled or server-side preprocessing.

## Security

The browser never receives the Fireworks API key. Imported data is schema-validated and size-limited. User text is rendered through React escaping. CSV exports neutralize spreadsheet formula prefixes. Private evidence and local OpenCode configuration are ignored by Git.

# Algorithms and Calculation Semantics

## Directed network model

Each road has stable endpoints, geometry, length, class, bridge flag, motor flag, and historical flood flags. Direction is supported as forward, backward, or bidirectional. The supplied historical export does not contain verified one-way attributes, so its roads are marked `directionQuality: unknown` and used bidirectionally. Directed behavior is verified with independent fixtures rather than inferred for real roads.

A binary min-heap Dijkstra implementation runs in `O((V + E) log V)` time. Multi-source traversal from eligible public facilities uses the reverse graph to calculate community-to-facility distances. Limited roads receive an explicit scenario-only distance penalty; this is not a travel-time estimate. No speed or ETA is shown without supporting data.

## Accessibility categories

The same dry network and facility rules establish the baseline. Each population area is counted once by its canonical H3 identifier:

- Reachable: connected to an eligible facility.
- Newly disconnected: reachable in baseline but not in the scenario.
- Previously disconnected: unreachable in both.
- Restored: unreachable in baseline but reachable in the scenario.
- No-road: no assigned network junction.
- Unknown: an unknown-status facility could provide the only available route.

No-road and unknown-facility populations are separated from confirmed disconnections. Population totals use unique area records; the data parser rejects duplicate area identifiers.

## Hospital semantics

Physical facility distance is calculated independently of service state. Operational, limited, and overloaded facilities can be service destinations; limited/overloaded facilities produce a constraint and an operational alternative when available. Unavailable and inaccessible facilities are excluded from service access. Unknown facilities produce uncertain access where they could provide the only route. No capacity or clinical suitability is invented.

## Community prioritization

The priority queue is a transparent heuristic, not a probability or clinical assessment. Factors include time since verified contact, access disruption, uncertain access, confirmed assistance history, assignment state, conflicting reports, and estimated population. Waiting/assignment state is derived from all incidents and assignments for the area. Only a resolved assignment confirms assistance. Assigned, en-route, arrived, cancelled, and resolved remain distinct.

## Resource allocation

Incidents are ranked by verified urgency, waiting time, previous assistance, and estimated population. Every compatible available resource is evaluated. For road resources, feasible network distance from the resource to the incident is required when route data exists. Distance, capacity, availability, capabilities, and deterministic tie-breaking influence selection. Missing route evidence is reported rather than replaced with straight-line distance. Boat ranking never treats a flooded road as a navigable water route. Human approval is required and active resource assignments are mutually exclusive.

## Repair analysis

Candidate selection uses reachable frontiers and disconnected-component population as a heuristic. Displayed single and paired repairs are recomputed exactly on the directed scenario graph. Pair gains are not sums of individual gains. The worker evaluates a bounded candidate set and discloses searched versus possible pairs. The critical-road watchlist is a bounded bridge/major-road closure simulation. The five-step plan is greedy and may select a pair when no single repair helps; it is not globally optimal.

## Medical camps

Candidate coverage uses reverse traversal from the candidate so the measurement follows community-to-camp direction. Existing healthcare coverage is excluded, and each newly covered area is counted once. The 5 km radius is an explicit assumption. Pending-verification sites are not field-approved safe locations.

## Replay and snapshots

Historical replay selects dry, peak, or late composites from one model; it is not a daily forecast. Scenario operations support undo, redo, reset, saved copies, and versioned export/import. Snapshot validation includes schema, versions, unique IDs, entity relationships, geographic references, road-state consistency, assignment conflicts, and timestamp requirements. Validation finishes before state mutation.

## AI boundary

Optional Fireworks-hosted open-weight inference extracts a structured draft. Plain and properly fenced JSON are accepted; malformed or ambiguous responses are rejected. AI cannot modify operational state directly. Manual intake, local duplicate review, and contradiction review remain available offline.

## Verification

Correctness uses hand-built directed fixtures, a naive reference implementation on generated graphs, asymmetric camp fixtures, pedestrian repair fixtures, paired-repair cases, allocation edge cases, and production browser workflows. Actual results are recorded in `TEST-RESULTS.md` and `BENCHMARKS.md`.

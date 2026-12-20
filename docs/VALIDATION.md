# Validation Methodology

## Prior-work checks performed

- Parsed both prior exports and recorded full SHA-256 hashes.
- Compared counts, entities, flags, motor filters, and decoded geometries.
- Recomputed all seven Lifeline district and per-upazila reachability totals with an independent in-memory traversal.
- Recomputed the Lemua corridor gain and all five cumulative repair-plan gains.
- Recomputed historical report confusion matrices from the public report and road-match CSV files.
- Reproduced Life Link's 20/31 result using `dep_*` and the any-piece rule.

These checks establish internal consistency only. They do not establish current road conditions or field accuracy.

## New application validation strategy

1. Hand-built directed graphs with known shortest paths.
2. Naive reference Dijkstra/BFS comparisons on small random graphs.
3. Baseline/current/newly disconnected/previously disconnected/unknown accounting.
4. Unique population aggregation and no-road handling.
5. Hospital closure and all-facilities-unavailable cases.
6. Single and paired repair cases with non-additive gains.
7. Resource conflict, reassignment, cancellation, and fairness tests.
8. Snapshot schema, corruption, migration, and conflict tests.
9. Offline browser reload and recovery with network disabled.
10. Keyboard, responsive viewport, and automated accessibility checks.
11. Actual performance measurements with device, dataset, cache state, and repetitions recorded.

No accuracy score is assigned to the new application without an independent, documented evaluation set.

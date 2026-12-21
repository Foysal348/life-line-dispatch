# Bug Tracker

Last updated: 2026-12-20. Status values: investigating, in progress, verified, blocked. Verification requires actual test evidence; a production build alone is insufficient.

| ID | Priority | Description and reproduction | Confirmed root cause | Implementation changes | Verification and result | Status |
|---|---|---|---|---|---|---|
| BUG-01 | P0 | Blank production map after waiting | Lazy MapLibre CSS changed `.map-canvas` to `position: relative`, producing 790 x 0 px | Load-order-independent absolute sizing, usable min-height, loading/error/retry states | Production map now 790 x 780 px; real content after 15 seconds, refresh and resize | Verified |
| BUG-02 | P0 | Map load/source race | Stale load closure and unapplied effects before style readiness | Latest-data refs, load-time replay, readiness-gated updates, cleanup | Slow lazy-module test changes scenario before readiness; latest dry data and hospital status pass | Verified |
| BUG-03 | P0 | Mobile topbar/navigation overlap and unnamed icon buttons | Desktop flex basis persisted; hidden spans removed accessible names | Mobile flex-basis reset, touch sizing, explicit localized aria labels | 320–1920 px matrix, both languages/themes, overflow/overlap checks pass | Verified |
| BUG-04 | P0 | Dispatch/community state divergence | Assignment state was not connected to community response derivation | Lifecycle-aware derivation, multi-incident precedence, resolution-only assistance confirmation | Unit lifecycle cases plus dispatch browser lifecycle pass | Verified |
| BUG-05 | P0 | Snapshot-related crashes | Non-null UI assertions and incomplete relational validation | Nullable guards, explicit schemas, relationship/geographic/dataset validation | Unit and browser invalid-import state-preservation tests pass | Verified |
| BUG-06 | P0 | Blank canvas passed old visual tests | DOM presence was mistaken for geographic rendering | Dimensions, rendered-feature counts, pixel diversity, screenshots, resize/fullscreen/offline assertions | Expanded map and visual tests pass | Verified |
| BUG-07 | P1 | Incomplete Bengali localization | Hardcoded strings and no completeness checks | Shared interpolated catalogs, panel integration, source scan | Catalog parity, hardcoded-JSX checks, and all-screen visual captures pass | Verified |
| BUG-08 | P1 | Incorrect Bengali dispatch spelling | Missing consonant | Corrected to the proper Bengali dispatch spelling using ASCII Unicode escapes | Exact catalog unit test and rendered Bengali screenshots pass | Verified |
| BUG-09 | P1 | Language/theme not persisted | Preferences absent from storage | Validated localStorage preferences with safe fallback | Refresh, offline reload, and invalid-storage recovery tests pass | Verified |
| BUG-10 | P1 | Duplicate truncated H3 labels | Eight-character prefixes collide | Collision-free base-36 sector ID from full canonical H3, full ID in details | 1,116/1,116 unique sector IDs verified | Verified |
| BUG-11 | P1 | Offline data-quality dependency | Audit asset and all-section offline behavior were not covered | Explicit audit/manifest precache and offline section suite | Every core section and audit content loads offline | Verified |
| BUG-12 | P1 | First-compatible resource selection | No eligible-resource ranking | Evaluate all eligible resources using route distance, capacity, availability and compatibility | Nearest-feasible, inaccessible, uncertainty, boat, and fairness unit tests pass | Verified |
| BUG-13 | P1 | Scenario controls diverged after external state changes | Independent local model/step state | Model and step derived from active scenario | Lazy-load scenario test and replay controls pass | Verified |
| BUG-14 | P1 | Contradictory manual road closure/reopening | Repair application only appended reopen IDs | Remove manual closure on repair; distinguish model override from manual reopen | Snapshot road conflict and repair apply/undo/redo browser tests pass | Verified |
| BUG-15 | P1 | Limited/overloaded hospital semantics matched operational | No service/physical separation | Physical distance, service constraint, and operational alternative fields | Limited-service alternative unit test and hospital browser changes pass | Verified |
| BUG-16 | P1 | Weak snapshot schema and incorrect conflict message | Generic records and no relational checks | Explicit assignment/activity schemas, IDs, versions, relationships, road/resource conflicts | Unit and browser schema/relationship/state-preservation tests pass | Verified |
| BUG-17 | P1 | Worker initialization failure cached forever | Rejected promise remained cached; worker errors persisted | Reset rejected promise, recreate failed worker, stale-request rejection, retry UI | Transient worker failure and successful explicit retry pass in production Chrome | Verified |
| BUG-18 | P2 | Small typography and contrast | Extensive 9–11 px labels | Coherent larger type scale, stronger contrast, touch targets | Axe, responsive, light/dark, and Bengali/English visual checks pass | Verified |
| BUG-19 | P2 | Raw H3 was primary identity | No descriptive identity | Unique sector labels, no invented village names, coordinates/full H3 in details | Dataset-wide uniqueness and rendered list checks pass | Verified |
| BUG-20 | P2 | Priority score unexplained | No category/factor/confidence breakdown | Localized categories, score factors, history, confidence and heuristic warning | Unit scoring and mobile/desktop explanation checks pass | Verified |
| BUG-21 | P2 | Community list repeated scans | Nested linear lookups and unpaginated rendering | Indexed records, memoized priorities, 50-row pagination | Indexed/paginated rendering measured at 0.341 seconds in final run | Verified |
| BUG-22 | P2 | Fenced AI JSON parsing failure | Direct JSON.parse | Safe plain/fenced extraction and schema validation | Plain/fenced/malformed/empty/schema/credential/failure unit tests pass | Verified |
| BUG-23 | P2 | API navigation fallback and caching risk | No explicit API denylist/policy | `/api/` navigation denylist and no runtime API caching | Offline API request has no HTML fallback and cache inspection finds no API entries | Verified |
| BUG-24 | P2 | Fullscreen/map lifecycle | Ref-based readiness and incomplete fullscreen handling | Ready state, ResizeObserver, fullscreen events, capability/error handling, cleanup | Entry/exit/resize/refresh and failure-state browser tests pass | Verified |
| BUG-25 | P2 | Walking repairs hardcoded motor eligibility | Candidate filters used `road.motor` | `vehicleAllows` profile-aware filtering | Pedestrian-only fixture passes | Verified |
| BUG-26 | P2 | Camp direction reversed for intended community-to-camp metric | Forward traversal from camp | Reverse traversal from camp | Asymmetric directed fixture passes | Verified |
| BUG-27 | P3 | Documentation lagged implementation | Tracker/test docs not updated after milestones | Active reconciliation and checkpoint records | Documentation reconciled with implementation and final test evidence | Verified |
| BUG-28 | P3 | Incomplete release regression | No full visual/offline/performance matrix | Full unit/browser, visual, offline, localization, and performance matrix | 39/39 unit and 19/19 browser tests pass | Verified |

## Additional defects discovered

| ID | Description | Resolution and verification | Status |
|---|---|---|---|
| BUG-29 | Population polygons used the road delta decoder, causing geographic streaks | Separate absolute polygon decoder, ring closure, packaged-data bounds tests; corrected screenshots inspected | Verified |
| BUG-30 | Hospital status updates reclassified upazila labels as hospital markers | Skip markers without a hospital ID; six hospital and six label markers verified separately | Verified |
| BUG-31 | Shortest-bridge repair ordering could prioritize zero-gain candidates | Rank candidates by disconnected-component population, then recompute exact directed outcomes; fixtures and browser analysis pass | Verified |

## Current verification boundary

All 31 recorded issues are verified resolved at the documented simulation/decision-support scope. Final combined regression: 39/39 unit tests and 19/19 browser tests. Actual benchmarks and visual evidence are recorded. Runtime AI remains separately unconfigured, and no field certification or deployment is claimed.

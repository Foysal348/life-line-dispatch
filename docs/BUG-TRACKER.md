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
| BUG-32 | Hospital metric changes were suspected to be ignored | Added independent engine-to-browser assertions for Sonagazi and Feni General; alternatives are preserved and only-facility loss disconnects fixtures | Verified |
| BUG-33 | Local AI 404, incorrect provenance, and default-location substitution | Runtime availability checks, explicit local parser, manual/local/AI provenance, required location, and validated AI draft tests | Verified |
| BUG-34 | Only two incidents received recommendations without explanations | Added nearest-feasible selection and a specific unmet reason for every other incident | Verified |
| BUG-35 | New incidents/observations could be lost on immediate reload | Ordered synchronous-update persistence queue, page-hide flush, and confirmed reset with optional export | Verified |
| BUG-36 | Scenario history and labels could diverge | Derived replay controls and browser-tested model/step undo, redo, and reset | Verified |
| BUG-37 | Marker propagation, label collisions, fullscreen, and dark map behavior | Marker event isolation, label offsets, collision-safe legend, CSS fullscreen fallback, and dark paint updates | Verified |
| BUG-38 | Search omitted sector codes and had no empty state | Sector-code and normalized/translated-name search, no-results feedback, and dismissal behavior | Verified |
| BUG-39 | Bengali terminology and offline font were incorrect/incomplete | Corrected operational terminology, normalized facility display names, and bundled Noto Sans Bengali | Verified |
| BUG-40 | Mobile navigation could clip or show simultaneous scrollbars | Hidden vertical overflow, horizontal tab scrolling, comfortable targets, and persistent language label | Verified |
| BUG-41 | Forms used generic alerts and could emit uncaught errors | Accessible inline validation, no alert suppression, and page-error assertions in clean browser workflows | Verified |
| BUG-42 | Snapshot lifecycle states could enable duplicate active assignments | Enforce assignment/incident/resource agreement and terminal availability; lifecycle regression fixtures pass | Verified |
| BUG-43 | Historical resolution masked newer waiting/cancelled incidents | Separate current need from assistance history; new fixtures and priority explanations pass | Verified |
| BUG-44 | Manual incidents never accrued waiting time | Separate simulation and real clocks; manual waiting-time fixture passes | Verified |
| BUG-45 | Repair/camp results could remain for a different scenario | Invalidate by scenario/version and block stale application; browser checks pass | Verified |
| BUG-46 | Snapshot conflicts ignored operational changes | Compare operational arrays and require review before replacement; new-work browser test passes | Verified |
| BUG-47 | UI could export values that failed reimport | Align limits and validate exports before download; zero-person and invalid-value fixtures pass | Verified |
| BUG-48 | Optional collections bypassed uniqueness/reference checks | Validate communities, observations, saved scenarios, and their road/hospital references | Verified |
| BUG-49 | Assignment timestamps did not enforce lifecycle history | Require prior states and chronological timestamps; malformed histories rejected | Verified |
| BUG-50 | Alternative routes could appear for stale area/scenario or fail silently | Request generation guards and visible no-result/error feedback; browser race check passes | Verified |
| BUG-51 | Cancelled-assignment points used the wrong explanation | Use the cancellation factor key and test it explicitly | Verified |
| BUG-52 | Editing a parsed incident left stale metadata and ignored capability selection | Invalidate edited drafts and export the visible capability choice; browser test passes | Verified |
| BUG-53 | Route-worker failure was misreported as unreachable routes | Explicit retryable route error; injected worker-failure browser test passes | Verified |
| BUG-54 | Bengali mode exposed internal codes and stale translated state | Operational formatters, translation-key state, localized generated labels, and locale-aware dates/numbers | Verified |
| BUG-55 | Mobile cards overlapped and dark status contrast failed | Exclusive selections, named close controls, and higher-contrast dark status colors | Verified |
| BUG-56 | Facility results did not select the requested facility | Select, scroll, focus, and highlight the requested facility; browser test passes | Verified |
| BUG-57 | AI requests could hang or apply out of order | Client timeouts, in-flight state, and request-generation guards; timeout and ordering tests pass | Verified |
| BUG-58 | Bengali duplicate/contradiction review used ASCII-only tokenization | Unicode-aware matching and Bengali location aliases; offline duplicate test passes | Verified |
| BUG-59 | Hiding roads left the selected highlight and narrow-screen collisions | Synchronize selected-road visibility and dismiss narrow-screen selection before layer editing | Verified |
| BUG-60 | Keyboard/dialog support was incomplete outside default view | Search-based feature selection, fullscreen Escape, reset focus management, and dialog tests | Verified |
| BUG-61 | Map error handler captured stale loading state | Use actual load lifecycle state and nonfatal post-ready warnings; map suite passes | Verified |
| BUG-62 | Root-absolute URLs prevented subpath hosting | Base-aware asset/API paths and production `/app/` rendering test pass | Verified |
| BUG-63 | Relative worker data URL resolved under `/assets/` | Resolve worker data against deployment root; production worker/map tests pass | Verified |
| BUG-64 | Scrollable operations panel was not keyboard accessible | Focusable labelled operations region; full language/theme accessibility matrix passes | Verified |

## Current verification boundary

All 64 recorded issues are verified resolved at the documented simulation/decision-support scope. Final verification includes unit, production browser, visual, responsive, offline, accessibility, and subpath-hosting checks. Actual benchmarks and visual evidence are recorded. Runtime AI remains separately unconfigured, and no field certification or external deployment is claimed.

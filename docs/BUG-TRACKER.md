# Bug Tracker

Started: 2026-12-20. Status values: investigating, in progress, verified, blocked. Verification requires actual test evidence; a production build alone is insufficient.

| ID | Priority | Description and reproduction | Confirmed root cause | Implementation changes | Verification and result | Status |
|---|---|---|---|---|---|---|
| BUG-01 | P0 | Blank production map; load desktop/mobile and wait 15 seconds | Under investigation; CSS sizing and WebGL lifecycle are being measured | Pending | Pending computed-size, source-readiness, pixel, screenshot, resize, and refresh checks | Investigating |
| BUG-02 | P0 | Map initialization/data race; throttle initialization and change scenarios during style loading | Load callback captures initial data; effects return before style readiness and are not replayed | Pending | Pending slow-load and out-of-order update tests | Investigating |
| BUG-03 | P0 | Mobile navigation overlap; test 320–1920 px in both languages/themes | Mobile topbar changes height without resetting desktop flex basis | Pending | Pending bounding-box overlap and overflow matrix | Investigating |
| BUG-04 | P0 | Dispatch/community state divergence; assign, depart, arrive, cancel, resolve an area incident | Assignment actions do not update community assignment/assistance history | Pending | Pending multi-incident lifecycle tests | Investigating |
| BUG-05 | P0 | Snapshot crashes; import missing entities and invalid geographic references | Non-null UI assertions and weak relational snapshot validation | Pending | Pending invalid-import state-preservation tests | Investigating |
| BUG-06 | P0 | Weak visual regression tests; blank canvas previously passed | Tests asserted DOM presence rather than usable dimensions and rendered features | Pending | Pending pixel/source/layout/screenshot assertions | Investigating |
| BUG-07 | P1 | Incomplete Bengali UI; inspect every view and state | Hardcoded strings and no completeness check | Pending | Pending key-completeness and rendered workflow tests | Investigating |
| BUG-08 | P1 | Incorrect Bengali dispatch spelling | Missing consonant in the translation catalog | Pending | Pending exact Unicode and screenshot check | Investigating |
| BUG-09 | P1 | Language/theme not persisted; refresh offline and restart | Preferences are absent from validated local persistence | Pending | Pending valid/invalid preference recovery tests | Investigating |
| BUG-10 | P1 | Duplicate truncated H3 labels; compare complete dataset | Eight-character prefixes are not unique | Pending | Pending uniqueness test and full-ID details | Investigating |
| BUG-11 | P1 | Offline data-quality failure; open every section after offline reload | Required audit asset is not explicitly included; offline section coverage is incomplete | Pending | Pending offline navigation and request tests | Investigating |
| BUG-12 | P1 | First-compatible resource selection; provide first resource farther than second | Eligible resources are not ranked by route distance/capacity/suitability | Pending | Pending nearest-feasible and uncertainty tests | Investigating |
| BUG-13 | P1 | Scenario controls diverge after undo/redo/reset/import/load | Local model/step state is independent of active scenario | Pending | Pending external-change synchronization tests | Investigating |
| BUG-14 | P1 | Contradictory road repair state; apply repair to manually closed road | Apply adds reopened IDs without removing manual closure IDs | Pending | Pending road-state, map, history, and snapshot tests | Investigating |
| BUG-15 | P1 | Hospital status semantics; compare limited/overloaded/operational | All three currently have identical eligibility and explanation | Pending | Pending physical/service/capability tests | Investigating |
| BUG-16 | P1 | Weak snapshot schema/conflict message; import inconsistent relationships | Generic assignment/activity records and no relational validation | Pending | Pending schema, uniqueness, transition, conflict, and state-preservation tests | Investigating |
| BUG-17 | P1 | Worker cannot recover from rejected initialization; fail then restore network | Rejected network promise remains cached; no stale-response policy | Pending | Pending transient failure/retry and rapid-change tests | Investigating |
| BUG-18 | P2 | Small typography; audit all labels in both themes/languages | Extensive 9–11 px type and marginal contrast | Pending | Pending readability, contrast, and screenshot review | Investigating |
| BUG-19 | P2 | Raw H3 is primary identity | No human-readable sector naming/details | Pending | Pending unique descriptive labels and full-coordinate details | Investigating |
| BUG-20 | P2 | Priority scores lack explanation | No category, factor breakdown, confidence, or heuristic label | Pending | Pending mobile/desktop explanation tests | Investigating |
| BUG-21 | P2 | Community render scans arrays repeatedly | Linear lookups nested inside list rendering and no pagination | Pending | Pending indexed lookup and measured rendering benchmark | Investigating |
| BUG-22 | P2 | Fenced AI JSON fails | Direct JSON.parse without safe fence extraction | Pending | Pending plain/fenced/malformed/empty/schema/timeout tests | Investigating |
| BUG-23 | P2 | API navigation fallback risk | No explicit API navigation denylist or sensitive-response policy | Pending | Pending generated SW and online/offline API tests | Investigating |
| BUG-24 | P2 | Fullscreen/map lifecycle unreliable | Map readiness depends on ref dependency; fullscreen exit/resize/error handling absent | Pending | Pending entry/exit/resize/unmount tests | Investigating |
| BUG-25 | P2 | Walking repair analysis uses motor flag | Candidate filtering is hardcoded to `road.motor` | Pending | Pending directed pedestrian fixture | Investigating |
| BUG-26 | P2 | Camp network direction may be reversed | Camp-to-community forward traversal is used for community-to-camp intent | Pending | Pending asymmetric directed fixture | Investigating |
| BUG-27 | P3 | Documentation does not match implementation | Tracker and test documents were not updated after implementation | Pending | Pending documentation reconciliation | Investigating |
| BUG-28 | P3 | Incomplete release regression | Full cross-viewport, offline, visual, localization, and performance matrix not yet run | Pending | Pending final release verification | Investigating |

## Additional defects discovered during this sprint

| ID | Description | Resolution |
|---|---|---|
| BUG-29 | Population polygons initially used the road delta decoder, producing geographic streaks | Absolute polygon decoding and ring closure implemented; packaged-data regression test added |

## Last confirmed operation before sprint

The existing repository was at `d95e603` with uncommitted application work. After preserving and reviewing that work, `npm test` passed 20 tests in 7 files and `npm run build` completed. Browser evidence had passed 6 tests, but those tests did not prove actual map content or all offline sections.

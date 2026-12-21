# Limitations

- Historical road and flood data do not describe current conditions.
- The network export lacks one-way, turn, layer, access, and speed attributes.
- Population values are 2026 Kontur estimates, not exact August 2024 residents or official BBS counts.
- Nineteen to twenty-five no-road areas, depending on motor filter, require separate treatment; missing data is not zero need.
- Hospital reachability does not establish beds, staff, supplies, or current operations.
- Flood extent and terrain depth do not prove road closure or safe vehicle passage.
- No safe boat route is inferred from flooded roads.
- Operational incidents, resources, contact history, and camp suitability are simulated unless explicitly marked otherwise.
- Local-first storage is not a shared multi-agency backend and does not send emergency messages.
- AI output is an unverified draft until a human approves it.
- Offline reload, every core section, dispatch recovery, and data-quality access were tested in production Chrome on a prepared device. Other browsers/devices still require their own preparation and verification.
- Previous 20/31 and 61.3% road-model results are small-sample historical comparisons, not application accuracy.
- External live river and forecast integration is unavailable until an authorized feed is independently verified.
- Raw UNOSAT flood polygons are not bundled; the map displays historical road-level model flags rather than a complete satellite-water layer.
- The application is a single-device local workspace, not a real-time multi-user operations service.
- The repair search is bounded and the sequence is greedy; neither is presented as globally optimal.

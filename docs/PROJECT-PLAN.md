# Project Plan

## Objective

Life Line Dispatch is an offline-first, human-reviewed disaster response decision-support application for Feni, Bangladesh. It combines historical road-access scenarios with incident verification, community follow-up, resource coordination, infrastructure comparison, and offline handover.

## Delivery sequence

1. Complete prior-work and data audits.
2. Establish a versioned local data package and provenance.
3. Build the typed application foundation and design system.
4. Implement the map and independent directed graph engine.
5. Add scenario, hospital, community, dispatch, infrastructure, camp, and replay workflows.
6. Add manual incident intake and optional server-side Fireworks open-weight inference.
7. Add PWA offline support, IndexedDB, snapshots, Bengali/English localization, and exports.
8. Verify correctness, accessibility, responsiveness, offline behavior, security, and performance.
9. Finalize documentation, demonstration materials, and release checklists.

## Dependencies

The canonical network and scenario model precede accessibility. Accessibility precedes hospital impact, repair, and camp analysis. Incident and resource models precede dispatch. Offline persistence and reporting integrate all operational modules. AI is optional and never blocks manual workflows.

## Acceptance strategy

Every phase has executable acceptance criteria in `REQUIREMENTS.md` and a status record in `PROGRESS.md`. Tests use independently constructed graphs and reference calculations. Measurements are reported with environment and dataset context. Simulated operational content is labelled and never presented as a real incident.

## Git strategy

Use the existing repository and preserve its history. Create small commits for verified milestones after reviewing status, diff, and recent history. Never commit secrets, private evidence, personal information, or unauthorized datasets. Never force-push or rewrite history. External deployment and competition submission require separate authorization.

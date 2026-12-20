# Data Quality and Supplementary Audit

## Verified structure

Life Link `feni.json` has a compact versioned schema with `flagOrder`, name and road-kind dictionaries, 19,004 nine-field road rows, 12 six-field facility rows, and 1,116 seven-field area rows. Road and area geometries use delta-encoded coordinates at five decimal places. Decoded road geometries exactly match the public Lifeline `roads_geom.json` export.

## Road and topology findings

- 17,786 roads are motorable in Life Link, compared with 18,279 in Lifeline. The 493-road difference is exactly the track class.
- 322 roads carry a bridge flag; 299 are motorable under the Life Link filter.
- Twelve self-loops, three zero-length motorable residential roads, 69 duplicate undirected endpoint pairs, six duplicate junction-coordinate groups, and one duplicate geometry pair require review rather than automatic deletion.
- All endpoint references are valid and decoded geometry endpoints match junctions.
- One-way, turn restrictions, access tags, layer, tunnel, surface, width, and speed are absent. Directed support must be tested independently and unknown direction must remain visible.

## Population and geography

- Total estimated population: 1,660,035.
- Life Link has 25 no-road areas containing 1,902 people; Lifeline has 19 containing 1,844 because of the different motor filter.
- Four area/upazila relationships in the Lifeline export disagree with point-in-polygon checks, affecting 11,411 estimated residents. Two centroids are outside all supplied polygons and two fall in a different polygon.
- The supplied `upazilas.geojson` is byte-identical to the Lifeline public file.
- No union-level boundaries are present.

## Flood model

The export contains six binary flags but no numeric depths, raw flood polygons, per-road observation times, or field verification. Peak and late multi-day composites cannot represent daily recession. Terrain-derived closure is an estimate, not a measurement of passability. The data cannot support safe boat routing or live forecasting.

## Previous 20/31 result

Life Link reports 20 correct predictions out of 31 historical road reports without documenting the confusion matrix in its own files. An independent calculation using the public Lifeline report/match CSV files and Life Link's flags reproduced 20/31 only for `dep_*` with the `any matched piece flooded` rule:

- True closed: 17
- False closed: 8
- True open: 3
- False open: 3
- Accuracy for this small historical road-model sample: 64.52%

This is not overall application accuracy. The reports are not a representative independent sample, several refer to the same corridor, four reports were unmatched, and multi-day composites overlap reopening reports. The current Lifeline export produces a different result, demonstrating version sensitivity.

## Required corrections and transformations

1. Preserve stable road IDs and decode geometries into a documented schema.
2. Add source URLs, full checksums, export timestamps, and license metadata.
3. Regenerate direction/access/layer attributes from permitted raw OSM data when available.
4. Reconcile the four area/upazila relationships and document centroid versus intersection rules.
5. Review zero lengths, self-loops, duplicate geometries, and disconnected components.
6. Compare population totals with BBS without treating Kontur estimates as official counts.
7. Verify facility identities and current operations independently.
8. Add Copernicus tile provenance and resolve UNOSAT license terms before further redistribution.
9. Keep all operational overlays explicitly simulated unless verified input is supplied.

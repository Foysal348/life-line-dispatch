# Data Sources

## Audited prior exports

### Life Link `feni.json`

- Local source supplied by the project owner: `D:\Hackathon\Amplify Your Ideas\public\data\feni.json`
- Audited SHA-256: `185062f85a3d9344651fd4b2b6a10fd643d1f05358e651163dbc7fea5bbb1f52`
- Version 1; 16,664 junctions, 19,004 roads, 12 facilities, and 1,116 population areas.
- Derived from the earlier Lifeline prepared network. It adds compact road and area geometries and uses a stricter motor filter that excludes tracks.

### Lifeline `graph.json`

- URL: https://github.com/Foysal348/lifeline/blob/main/web/public/data/graph.json
- Audited SHA-256: `a06a0849a817afd6481f08374d326f7e979d60ffd71a50abc177a3127ca37d0d`
- 16,664 junctions, 19,004 roads, 12 facilities, 1,116 areas, and seven source records.

The two exports share geometry and core entities but are not identical. Life Link excludes 493 tracks from motor access, has 25 no-road areas containing 1,902 people, and contains different terrain-derived flags. Unicode normalization accounts for apparent road-name differences. One area longitude differs by 0.00001 degrees.

## Upstream sources

| Dataset | Source | License evidence | Use and limitation |
|---|---|---|---|
| Roads and most facilities | HOT/OSM Bangladesh via HDX | HDX metadata: ODbL 1.0 | Historical network; attribution and applicable share-alike required |
| Fulgazi facility | DGHS Facility Registry | Public registry; explicit redistribution license not found | Identity/location require independent verification |
| Population | Kontur Population Bangladesh, 400 m H3 | HDX metadata: CC BY | 2026 release used as a historical proxy, not a 2024 census |
| Flood extent | UNOSAT FL20240825BGD | README says CC BY 3.0 IGO; HDX package says CC BY-SA | License conflict recorded; historical preliminary observation only |
| Terrain | Copernicus DEM GLO-30 | Copernicus DEM license; free public use with terms | Approximate surface elevation; source checksums absent from prior export |
| Boundaries | COD-AB Bangladesh | HDX metadata: CC BY-IGO | Six upazila polygons; no union boundaries |

## Source URLs

- https://data.humdata.org/dataset/hotosm_bgd_roads
- https://data.humdata.org/dataset/hotosm_bgd_health_facilities
- https://data.humdata.org/dataset/kontur-population-bangladesh
- https://data.humdata.org/dataset/cod-ab-bgd
- https://data.humdata.org/dataset/satellite-detected-water-extents-between-28-august-4-september-2024-in-bangladesh
- https://registry.opendata.aws/copernicus-dem/
- https://www.openstreetmap.org/copyright

## Acquisition policy

Only permitted public datasets are used. Current operational status is not inferred from historical exports. Additional BBS, DGHS, FFWC, WorldPop, or administrative data must be independently checked for version, geographic relationship, and permission before integration. Full SHA-256 checksums and transformation descriptions are required for new acquisitions.

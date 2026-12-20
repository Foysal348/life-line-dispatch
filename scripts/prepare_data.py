"""Validate and package the owner-supplied historical Feni dataset.

This script reads data only from the supplied prior prototype and writes a new,
explicitly attributed package in this project. It does not read implementation code.
"""

from __future__ import annotations

import argparse
import collections
import hashlib
import json
from pathlib import Path

EXPECTED_FLAGS = ["sat_peak", "dem_peak", "sat_late", "dem_late", "dep_peak", "dep_late"]


def sha256(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def decode_geometry(values: list[int]) -> list[list[float]]:
    if len(values) < 4 or len(values) % 2:
        raise ValueError("Invalid delta-encoded geometry")
    x = values[0] / 100000
    y = values[1] / 100000
    points = [[x, y]]
    for index in range(2, len(values), 2):
        x += values[index] / 100000
        y += values[index + 1] / 100000
        points.append([round(x, 5), round(y, 5)])
    return points


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--boundaries", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("public/data"))
    args = parser.parse_args()

    source_bytes = args.input.read_bytes()
    data = json.loads(source_bytes)
    boundary_bytes = args.boundaries.read_bytes()
    boundaries = json.loads(boundary_bytes)

    assert data["version"] == 1
    assert data["district"] == "Feni"
    assert data["flagOrder"] == EXPECTED_FLAGS
    assert data["junctionCount"] == 16664
    assert len(data["roads"]) == 19004
    assert len(data["hospitals"]) == 12
    assert len(data["areas"]) == 1116
    assert boundaries["type"] == "FeatureCollection"
    assert len(boundaries["features"]) == 6

    junction_ids: set[int] = set()
    road_kinds = collections.Counter()
    self_loops = 0
    zero_lengths = 0
    geometry_signatures: dict[str, int] = {}
    duplicate_geometries = 0
    for road_id, road in enumerate(data["roads"]):
        assert len(road) == 9
        start, end, kind, _name, _bridge, length, _flags, _motor, encoded = road
        assert isinstance(start, int) and isinstance(end, int)
        junction_ids.add(start)
        junction_ids.add(end)
        road_kinds[data["kinds"][kind]] += 1
        self_loops += int(start == end)
        zero_lengths += int(length <= 0)
        points = decode_geometry(encoded)
        assert all(-180 <= point[0] <= 180 and -90 <= point[1] <= 90 for point in points)
        signature = json.dumps(points, separators=(",", ":"))
        if signature in geometry_signatures:
            duplicate_geometries += 1
        geometry_signatures[signature] = road_id

    assert len(junction_ids) == data["junctionCount"]
    population = sum(area[1] for area in data["areas"])
    no_road = [area for area in data["areas"] if area[5] < 0]
    assert population == 1660035
    assert len(no_road) == 25

    data["provenance"] = {
        "title": "Feni historical response network",
        "temporalScope": "August-September 2024 historical model; population release 2026",
        "sourceSha256": sha256(source_bytes),
        "packagedBy": "Life Line Dispatch scripts/prepare_data.py",
        "operationalStatus": "Historical reference data with simulated operational overlays",
        "attribution": "OpenStreetMap contributors; Kontur; UNOSAT/UNITAR; Copernicus; COD-AB; DGHS",
        "licenseRecord": "See ATTRIBUTIONS.md and docs/DATA-SOURCES.md",
    }
    args.output.mkdir(parents=True, exist_ok=True)
    network_bytes = json.dumps(data, ensure_ascii=True, separators=(",", ":")).encode("ascii")
    boundary_output = json.dumps(boundaries, ensure_ascii=True, separators=(",", ":")).encode("ascii")
    (args.output / "feni.json").write_bytes(network_bytes)
    (args.output / "upazilas.geojson").write_bytes(boundary_output)

    audit = {
        "schemaVersion": 1,
        "sourceSha256": sha256(source_bytes),
        "counts": {
            "junctions": data["junctionCount"],
            "roads": len(data["roads"]),
            "motorRoads": sum(bool(road[7]) for road in data["roads"]),
            "bridges": sum(bool(road[4]) for road in data["roads"]),
            "hospitals": len(data["hospitals"]),
            "areas": len(data["areas"]),
            "population": population,
            "noRoadAreas": len(no_road),
            "noRoadPopulation": sum(area[1] for area in no_road),
        },
        "quality": {
            "selfLoops": self_loops,
            "zeroLengths": zero_lengths,
            "duplicateGeometryPairs": duplicate_geometries,
            "roadKinds": dict(road_kinds),
            "directedAttributesAvailable": False,
            "speedAttributesAvailable": False,
            "currentOperationalStatusAvailable": False,
            "unionBoundariesAvailable": False,
        },
        "historicalRoadModelCheck": {
            "matchedReports": 31,
            "correct": 20,
            "model": "dep_*",
            "rule": "any matched road piece flooded",
            "confusion": {"trueClosed": 17, "falseClosed": 8, "trueOpen": 3, "falseOpen": 3},
            "warning": "Small non-random historical road-model sample; not application accuracy",
        },
    }
    audit_bytes = json.dumps(audit, ensure_ascii=True, indent=2).encode("ascii")
    (args.output / "audit.json").write_bytes(audit_bytes)
    manifest = {
        "schemaVersion": 1,
        "files": {
            "feni.json": {"bytes": len(network_bytes), "sha256": sha256(network_bytes)},
            "upazilas.geojson": {"bytes": len(boundary_output), "sha256": sha256(boundary_output)},
            "audit.json": {"bytes": len(audit_bytes), "sha256": sha256(audit_bytes)},
        },
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="ascii")
    print("Validated and packaged 16,664 junctions, 19,004 roads, 12 facilities, and 1,116 areas.")
    print("Population total: 1,660,035; no-road population: 1,902. Historical data only.")


if __name__ == "__main__":
    main()

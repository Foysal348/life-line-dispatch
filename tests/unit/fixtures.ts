import type { NetworkData, Road } from '../../src/data/types';

export function road(id: number, from: number, to: number, lengthM = 100, extra: Partial<Road> = {}): Road {
  return {
    id, from, to, kind: 'residential', name: null, bridge: false, lengthM,
    flags: { sat_peak: false, dem_peak: false, sat_late: false, dem_late: false, dep_peak: false, dep_late: false },
    motor: true, geometry: [[from, 0], [to, 0]], oneWay: null, directionQuality: 'unknown', ...extra,
  };
}

export function network(roads: Road[], hospitals: Array<[string, number]>, areas: Array<[string, number, number | null]>): NetworkData {
  const count = Math.max(0, ...roads.flatMap((item) => [item.from, item.to]), ...hospitals.map((item) => item[1]), ...areas.map((item) => item[2] ?? 0)) + 1;
  return {
    district: 'Test', bbox: [0, 0, count, 1],
    junctions: Array.from({ length: count }, (_, id) => ({ id, lon: id, lat: 0 })),
    roads,
    hospitals: hospitals.map(([id, junction]) => ({ id, name: id, kind: 'district', lon: junction, lat: 0, junction })),
    areas: areas.map(([id, population, junction]) => ({ id, population, lon: junction ?? 0, lat: 0, upazila: 'Test', junction, polygon: [] })),
    provenance: {},
  };
}

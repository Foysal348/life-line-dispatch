import type { FloodFlag, GeoBoundaryCollection, HospitalKind, NetworkData, Road } from './types';
import { appPath } from './paths';

type CompactRoad = [number, number, number, number, number, number, number, number, number[]];
type CompactHospital = [string, string, HospitalKind, number, number, number];
type CompactArea = [string, number, number, number, string, number, number[]];

interface CompactNetwork {
  version: number;
  district: string;
  bbox: [number, number, number, number];
  flagOrder: FloodFlag[];
  names: string[];
  kinds: string[];
  junctionCount: number;
  roads: CompactRoad[];
  hospitals: CompactHospital[];
  areas: CompactArea[];
  provenance: Record<string, unknown>;
}

export function decodeGeometry(values: number[]): [number, number][] {
  if (values.length < 4 || values.length % 2 !== 0) throw new Error('Invalid encoded geometry');
  let x = values[0] / 100000;
  let y = values[1] / 100000;
  const points: [number, number][] = [[x, y]];
  for (let index = 2; index < values.length; index += 2) {
    x += values[index] / 100000;
    y += values[index + 1] / 100000;
    points.push([round5(x), round5(y)]);
  }
  return points;
}

const round5 = (value: number) => Math.round(value * 100000) / 100000;

export function decodePolygon(values: number[]): [number, number][] {
  if (values.length < 6 || values.length % 2 !== 0) throw new Error('Invalid encoded polygon');
  const points: [number, number][] = [];
  for (let index = 0; index < values.length; index += 2) points.push([values[index] / 100000, values[index + 1] / 100000]);
  if (points[0][0] !== points[points.length - 1][0] || points[0][1] !== points[points.length - 1][1]) points.push([...points[0]]);
  return points;
}

export function parseNetwork(compact: CompactNetwork): NetworkData {
  if (compact.version !== 1 || compact.district !== 'Feni') throw new Error('Unsupported network package');
  const junctions = Array.from({ length: compact.junctionCount }, (_, id) => ({ id, lon: Number.NaN, lat: Number.NaN }));
  const roads: Road[] = compact.roads.map((row, id) => {
    const [from, to, kindIndex, nameIndex, bridge, lengthM, bits, motor, encoded] = row;
    const geometry = decodeGeometry(encoded);
    if (geometry.some(([lon, lat]) => !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90)) throw new Error(`Road ${id} has invalid coordinates`);
    if (lengthM < 0) throw new Error(`Road ${id} has a negative length`);
    if (geometry[0][0] !== undefined) {
      junctions[from] = { id: from, lon: geometry[0][0], lat: geometry[0][1] };
      const end = geometry[geometry.length - 1];
      junctions[to] = { id: to, lon: end[0], lat: end[1] };
    }
    const flags = Object.fromEntries(compact.flagOrder.map((flag, bit) => [flag, Boolean(bits & (1 << bit))])) as Record<FloodFlag, boolean>;
    return {
      id, from, to, kind: compact.kinds[kindIndex], name: nameIndex < 0 ? null : compact.names[nameIndex],
      bridge: Boolean(bridge), lengthM, flags, motor: Boolean(motor), geometry,
      oneWay: null, directionQuality: 'unknown',
    };
  });
  if (junctions.some((junction) => !Number.isFinite(junction.lon) || !Number.isFinite(junction.lat) || Math.abs(junction.lon) > 180 || Math.abs(junction.lat) > 90)) {
    throw new Error('Network contains junctions without valid coordinates');
  }
  if (new Set(compact.hospitals.map((hospital) => hospital[0])).size !== compact.hospitals.length) throw new Error('Duplicate hospital identifiers');
  if (new Set(compact.areas.map((area) => area[0])).size !== compact.areas.length) throw new Error('Duplicate population-area identifiers');
  for (const hospital of compact.hospitals) if (hospital[5] < 0 || hospital[5] >= compact.junctionCount) throw new Error('Hospital has an invalid junction');
  for (const area of compact.areas) {
    if (area[1] < 0 || !Number.isFinite(area[1])) throw new Error('Area has an invalid population');
    if (area[5] >= compact.junctionCount) throw new Error('Area has an invalid junction');
  }
  return {
    district: compact.district,
    bbox: compact.bbox,
    junctions,
    roads,
    hospitals: compact.hospitals.map(([id, name, kind, lon, lat, junction]) => ({ id, name, kind, lon, lat, junction })),
    areas: compact.areas.map(([id, population, lon, lat, upazila, junction, polygon]) => ({
      id, population, lon, lat, upazila, junction: junction < 0 ? null : junction, polygon: decodePolygon(polygon),
    })),
    provenance: compact.provenance,
  };
}

export async function loadNetwork(): Promise<{ network: NetworkData; boundaries: GeoBoundaryCollection }> {
  const asset = (path: string) => typeof document === 'undefined' ? new URL(`../${path}`, self.location.href).toString() : appPath(path);
  const [networkResponse, boundaryResponse] = await Promise.all([fetch(asset('data/feni.json')), fetch(asset('data/upazilas.geojson'))]);
  if (!networkResponse.ok || !boundaryResponse.ok) throw new Error('Local geographic data could not be loaded');
  const [compact, boundaries] = await Promise.all([networkResponse.json(), boundaryResponse.json()]);
  return { network: parseNetwork(compact), boundaries };
}

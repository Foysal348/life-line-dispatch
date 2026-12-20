export type FloodFlag = 'sat_peak' | 'dem_peak' | 'sat_late' | 'dem_late' | 'dep_peak' | 'dep_late';
export type HospitalKind = 'district' | 'upazila' | 'specialist' | 'private';
export type HospitalStatus = 'operational' | 'limited' | 'overloaded' | 'inaccessible' | 'unavailable' | 'unknown';
export type VehicleProfile = 'ambulance' | 'rescue' | 'engineering' | 'relief' | 'foot';

export interface Road {
  id: number;
  from: number;
  to: number;
  kind: string;
  name: string | null;
  bridge: boolean;
  lengthM: number;
  flags: Record<FloodFlag, boolean>;
  motor: boolean;
  geometry: [number, number][];
  oneWay: 'forward' | 'backward' | null;
  directionQuality: 'unknown' | 'verified';
}

export interface Junction { id: number; lon: number; lat: number }

export interface Hospital {
  id: string;
  name: string;
  kind: HospitalKind;
  lon: number;
  lat: number;
  junction: number;
}

export interface PopulationArea {
  id: string;
  population: number;
  lon: number;
  lat: number;
  upazila: string;
  junction: number | null;
  polygon: [number, number][];
}

export interface NetworkData {
  district: string;
  bbox: [number, number, number, number];
  junctions: Junction[];
  roads: Road[];
  hospitals: Hospital[];
  areas: PopulationArea[];
  provenance: Record<string, unknown>;
}

export interface Scenario {
  id: string;
  name: string;
  floodFlag: FloodFlag | null;
  closedRoads: number[];
  reopenedRoads: number[];
  limitedRoads: number[];
  hospitalStatuses: Record<string, HospitalStatus>;
  vehicle: VehicleProfile;
  mode: 'historical-simulation' | 'user-defined';
}

export interface AreaAccess {
  areaId: string;
  status: 'reachable' | 'newly-disconnected' | 'previously-disconnected' | 'restored' | 'no-road' | 'unknown';
  baselineReachable: boolean;
  reachable: boolean;
  distanceM: number | null;
  baselineDistanceM: number | null;
  hospitalId: string | null;
  hospitalStatus: HospitalStatus | null;
  physicalHospitalDistanceM: number | null;
  serviceConstraint: 'limited-services' | 'overloaded' | null;
  alternativeHospitalId: string | null;
  alternativeDistanceM: number | null;
}

export interface AccessSummary {
  totalPopulation: number;
  reachablePopulation: number;
  baselineReachablePopulation: number;
  newlyDisconnectedPopulation: number;
  previouslyDisconnectedPopulation: number;
  restoredPopulation: number;
  noRoadPopulation: number;
  uncertainPopulation: number;
  reachableAreas: number;
  newlyDisconnectedAreas: number;
  serviceConstrainedPopulation: number;
}

export interface AccessResult {
  areas: AreaAccess[];
  summary: AccessSummary;
  byUpazila: Record<string, { total: number; reachable: number; newlyDisconnected: number }>;
  distances: Float64Array;
  nearestHospitals: Int32Array;
  previousNodes: Int32Array;
  previousRoads: Int32Array;
  elapsedMs: number;
}

export interface GeoBoundaryCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: { name: string; pcode: string };
    geometry: { type: 'Polygon'; coordinates: number[][][] };
  }>;
}

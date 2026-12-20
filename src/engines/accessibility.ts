import type { AccessResult, AreaAccess, HospitalStatus, NetworkData, Scenario } from '../data/types';
import { buildGraph, multiSourceDijkstra } from './graph';

export const DEFAULT_HOSPITAL_STATUSES: Record<string, HospitalStatus> = {};

export function baselineScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: 'baseline', name: 'Dry baseline', floodFlag: null, closedRoads: [], reopenedRoads: [], limitedRoads: [],
    hospitalStatuses: {}, vehicle: 'ambulance', mode: 'historical-simulation', ...overrides,
  };
}

export function eligibleHospitalSources(network: NetworkData, scenario: Scenario, includeUnknown = false) {
  return network.hospitals.flatMap((hospital, hospitalIndex) => {
    if (hospital.kind !== 'district' && hospital.kind !== 'upazila') return [];
    const status = scenario.hospitalStatuses[hospital.id] ?? 'operational';
    if (status === 'unavailable' || status === 'inaccessible' || (status === 'unknown' && !includeUnknown)) return [];
    return [{ junction: hospital.junction, hospitalIndex }];
  });
}

export function computeAccessibility(network: NetworkData, scenario: Scenario): AccessResult {
  const started = performance.now();
  const baseline = baselineScenario({ vehicle: scenario.vehicle });
  const baselinePath = multiSourceDijkstra(buildGraph(network, baseline), eligibleHospitalSources(network, baseline));
  const currentPath = multiSourceDijkstra(buildGraph(network, scenario), eligibleHospitalSources(network, scenario));
  const hasUnknownHospital = network.hospitals.some((hospital) => scenario.hospitalStatuses[hospital.id] === 'unknown');
  const uncertainPath = hasUnknownHospital
    ? multiSourceDijkstra(buildGraph(network, scenario), eligibleHospitalSources(network, scenario, true))
    : null;
  const areas: AreaAccess[] = network.areas.map((area) => {
    if (area.junction === null) {
      return { areaId: area.id, status: 'no-road', baselineReachable: false, reachable: false, distanceM: null, baselineDistanceM: null, hospitalId: null };
    }
    const baselineDistance = baselinePath.distances[area.junction];
    const distance = currentPath.distances[area.junction];
    const baselineReachable = Number.isFinite(baselineDistance);
    const reachable = Number.isFinite(distance);
    const hospitalIndex = currentPath.nearestHospitals[area.junction];
    const potentiallyReachable = area.junction !== null && uncertainPath && Number.isFinite(uncertainPath.distances[area.junction]);
    const status = reachable
      ? baselineReachable ? 'reachable' : 'restored'
      : potentiallyReachable ? 'unknown' : baselineReachable ? 'newly-disconnected' : 'previously-disconnected';
    return {
      areaId: area.id, status, baselineReachable, reachable,
      distanceM: reachable ? distance : null,
      baselineDistanceM: baselineReachable ? baselineDistance : null,
      hospitalId: hospitalIndex >= 0 ? network.hospitals[hospitalIndex].id : null,
    };
  });
  const summary = {
    totalPopulation: 0, reachablePopulation: 0, baselineReachablePopulation: 0,
    newlyDisconnectedPopulation: 0, previouslyDisconnectedPopulation: 0, restoredPopulation: 0,
    noRoadPopulation: 0, uncertainPopulation: 0, reachableAreas: 0, newlyDisconnectedAreas: 0,
  };
  const byUpazila: AccessResult['byUpazila'] = {};
  const accessByArea = new Map(areas.map((access) => [access.areaId, access]));
  for (const area of network.areas) {
    const access = accessByArea.get(area.id)!;
    summary.totalPopulation += area.population;
    if (access.baselineReachable) summary.baselineReachablePopulation += area.population;
    if (access.reachable) { summary.reachablePopulation += area.population; summary.reachableAreas += 1; }
    if (access.status === 'newly-disconnected') {
      summary.newlyDisconnectedPopulation += area.population; summary.newlyDisconnectedAreas += 1;
    }
    if (access.status === 'previously-disconnected') summary.previouslyDisconnectedPopulation += area.population;
    if (access.status === 'restored') summary.restoredPopulation += area.population;
    if (access.status === 'no-road') summary.noRoadPopulation += area.population;
    if (access.status === 'no-road' || access.status === 'unknown') summary.uncertainPopulation += area.population;
    const group = byUpazila[area.upazila] ??= { total: 0, reachable: 0, newlyDisconnected: 0 };
    group.total += area.population;
    if (access.reachable) group.reachable += area.population;
    if (access.status === 'newly-disconnected') group.newlyDisconnected += area.population;
  }
  return { areas, summary, byUpazila, ...currentPath, elapsedMs: performance.now() - started };
}

export function pathForArea(network: NetworkData, result: AccessResult, areaId: string) {
  const area = network.areas.find((candidate) => candidate.id === areaId);
  if (!area || area.junction === null || !Number.isFinite(result.distances[area.junction])) return null;
  const roads: number[] = [];
  const nodes: number[] = [area.junction];
  let node = area.junction;
  const seen = new Set<number>();
  while (result.previousNodes[node] >= 0 && !seen.has(node)) {
    seen.add(node); roads.push(result.previousRoads[node]); node = result.previousNodes[node]; nodes.push(node);
  }
  return { roads, nodes, hospitalId: result.areas.find((item) => item.areaId === areaId)?.hospitalId ?? null };
}

import type { NetworkData, Scenario } from '../data/types';
import { computeAccessibility } from './accessibility';
import { buildGraph, multiSourceDijkstra } from './graph';

export interface CampCandidate {
  id: string;
  name: string;
  junction: number;
  suitability: 'field-verified' | 'pending-verification';
}

export interface CampCoverage {
  candidate: CampCandidate;
  incrementalPopulation: number;
  incrementalAreas: number;
  radiusM: number;
}

export function analyzeCampCoverage(network: NetworkData, scenario: Scenario, candidates: CampCandidate[], radiusM = 5000): CampCoverage[] {
  const access = computeAccessibility(network, scenario);
  const covered = new Set(access.areas.filter((area) => area.reachable).map((area) => area.areaId));
  const graph = buildGraph(network, scenario);
  return candidates.map((candidate) => {
    const path = multiSourceDijkstra(graph, [{ junction: candidate.junction, hospitalIndex: 0 }], false);
    let incrementalPopulation = 0;
    let incrementalAreas = 0;
    for (const area of network.areas) {
      if (covered.has(area.id) || area.junction === null) continue;
      if (path.distances[area.junction] <= radiusM) {
        incrementalPopulation += area.population;
        incrementalAreas += 1;
      }
    }
    return { candidate, incrementalPopulation, incrementalAreas, radiusM };
  }).sort((a, b) => b.incrementalPopulation - a.incrementalPopulation || a.candidate.id.localeCompare(b.candidate.id));
}

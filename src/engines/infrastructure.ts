import type { NetworkData, Scenario } from '../data/types';
import { computeAccessibility } from './accessibility';
import { effectiveClosedRoads } from './graph';

export interface RepairResult {
  roadIds: number[];
  gainPopulation: number;
  reachablePopulation: number;
  bridge: boolean;
  lengthM: number;
}

export interface RepairAnalysis {
  baselineReachable: number;
  single: RepairResult[];
  pairs: RepairResult[];
  candidatesConsidered: number;
  pairsSearched: number;
  pairsPossible: number;
  truncated: boolean;
}

export function analyzeRepairs(network: NetworkData, scenario: Scenario, candidateLimit = 10): RepairAnalysis {
  const baseline = computeAccessibility(network, scenario);
  const closed = effectiveClosedRoads(network, scenario);
  const candidates = network.roads.filter((road) => closed.has(road.id) && road.motor)
    .sort((a, b) => Number(b.bridge) - Number(a.bridge) || b.lengthM - a.lengthM || a.id - b.id)
    .slice(0, candidateLimit);
  const evaluate = (roadIds: number[]): RepairResult => {
    const result = computeAccessibility(network, { ...scenario, reopenedRoads: [...scenario.reopenedRoads, ...roadIds] });
    return {
      roadIds, gainPopulation: result.summary.reachablePopulation - baseline.summary.reachablePopulation,
      reachablePopulation: result.summary.reachablePopulation,
      bridge: roadIds.some((id) => network.roads[id].bridge),
      lengthM: roadIds.reduce((sum, id) => sum + network.roads[id].lengthM, 0),
    };
  };
  const single = candidates.map((road) => evaluate([road.id])).sort((a, b) => b.gainPopulation - a.gainPopulation || a.lengthM - b.lengthM);
  const pairs: RepairResult[] = [];
  for (let left = 0; left < candidates.length; left += 1) {
    for (let right = left + 1; right < candidates.length; right += 1) {
      pairs.push(evaluate([candidates[left].id, candidates[right].id]));
    }
  }
  pairs.sort((a, b) => b.gainPopulation - a.gainPopulation || a.lengthM - b.lengthM);
  const totalClosed = network.roads.filter((road) => closed.has(road.id) && road.motor).length;
  return {
    baselineReachable: baseline.summary.reachablePopulation, single, pairs,
    candidatesConsidered: candidates.length, pairsSearched: pairs.length,
    pairsPossible: totalClosed * (totalClosed - 1) / 2, truncated: totalClosed > candidates.length,
  };
}

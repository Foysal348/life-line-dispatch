import type { NetworkData, Scenario } from '../data/types';
import { computeAccessibility } from './accessibility';
import { buildGraph, effectiveClosedRoads, vehicleAllows } from './graph';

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
  const isReachable = (junction: number) => Number.isFinite(baseline.distances[junction]);
  const frontier = network.roads.filter((road) => closed.has(road.id) && vehicleAllows(road, scenario.vehicle) && isReachable(road.from) !== isReachable(road.to));
  const frontierNodes = new Set(frontier.flatMap((road) => [road.from, road.to]));
  const candidatePool = frontier.length
    ? network.roads.filter((road) => closed.has(road.id) && vehicleAllows(road, scenario.vehicle) && (frontierNodes.has(road.from) || frontierNodes.has(road.to)))
    : network.roads.filter((road) => closed.has(road.id) && vehicleAllows(road, scenario.vehicle));
  const componentByJunction = new Int32Array(network.junctions.length); componentByJunction.fill(-1);
  const componentPopulation: number[] = [];
  const graph = buildGraph(network, scenario);
  for (let start = 0; start < network.junctions.length; start += 1) {
    if (componentByJunction[start] >= 0) continue;
    const component = componentPopulation.length; const stack = [start]; componentByJunction[start] = component;
    while (stack.length) {
      const node = stack.pop()!;
      for (const edge of graph.forward[node]) if (componentByJunction[edge.to] < 0) { componentByJunction[edge.to] = component; stack.push(edge.to); }
    }
    componentPopulation.push(0);
  }
  for (const area of network.areas) if (area.junction !== null) componentPopulation[componentByJunction[area.junction]] += area.population;
  const candidates = candidatePool
    .map((road) => ({ road, estimatedComponentPopulation: Math.max(...[road.from, road.to].filter((node) => !isReachable(node)).map((node) => componentPopulation[componentByJunction[node]]), 0) }))
    .sort((a, b) => b.estimatedComponentPopulation - a.estimatedComponentPopulation || Number(b.road.bridge) - Number(a.road.bridge) || a.road.lengthM - b.road.lengthM || a.road.id - b.road.id)
    .slice(0, candidateLimit)
    .map((item) => item.road);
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
  const totalClosed = network.roads.filter((road) => closed.has(road.id) && vehicleAllows(road, scenario.vehicle)).length;
  return {
    baselineReachable: baseline.summary.reachablePopulation, single, pairs,
    candidatesConsidered: candidates.length, pairsSearched: pairs.length,
    pairsPossible: totalClosed * (totalClosed - 1) / 2, truncated: totalClosed > candidates.length,
  };
}

export interface CriticalRoadResult { roadId: number; populationCut: number; bridge: boolean; lengthM: number }
export interface RepairSequenceStep { step: number; roadIds: number[]; incrementalGain: number; cumulativeGain: number }
export interface InfrastructureAnalysis extends RepairAnalysis { critical: CriticalRoadResult[]; sequence: RepairSequenceStep[] }

export function analyzeCriticalRoads(network: NetworkData, scenario: Scenario, limit = 12): CriticalRoadResult[] {
  const current = computeAccessibility(network, scenario);
  const closed = effectiveClosedRoads(network, scenario);
  const candidates = network.roads.filter((road) => !closed.has(road.id) && vehicleAllows(road, scenario.vehicle) && (road.bridge || ['trunk', 'primary', 'secondary', 'tertiary'].includes(road.kind)))
    .sort((a, b) => Number(b.bridge) - Number(a.bridge) || b.lengthM - a.lengthM || a.id - b.id)
    .slice(0, limit);
  return candidates.map((road) => {
    const result = computeAccessibility(network, { ...scenario, closedRoads: [...new Set([...scenario.closedRoads, road.id])], reopenedRoads: scenario.reopenedRoads.filter((id) => id !== road.id) });
    return { roadId: road.id, populationCut: current.summary.reachablePopulation - result.summary.reachablePopulation, bridge: road.bridge, lengthM: road.lengthM };
  }).sort((a, b) => b.populationCut - a.populationCut || a.roadId - b.roadId);
}

export function analyzeInfrastructure(network: NetworkData, scenario: Scenario): InfrastructureAnalysis {
  const repairs = analyzeRepairs(network, scenario, 8);
  const critical = analyzeCriticalRoads(network, scenario);
  const sequence: RepairSequenceStep[] = [];
  let working = { ...scenario };
  let cumulative = 0;
  for (let index = 0; index < 5; index += 1) {
    const analysis = analyzeRepairs(network, working, 6);
    const best = [analysis.single[0], analysis.pairs[0]].filter(Boolean).sort((a, b) => b.gainPopulation - a.gainPopulation)[0];
    if (!best || best.gainPopulation <= 0) break;
    cumulative += best.gainPopulation;
    sequence.push({ step: index + 1, roadIds: best.roadIds, incrementalGain: best.gainPopulation, cumulativeGain: cumulative });
    working = {
      ...working,
      closedRoads: working.closedRoads.filter((id) => !best.roadIds.includes(id)),
      reopenedRoads: [...new Set([...working.reopenedRoads, ...best.roadIds])],
    };
  }
  return { ...repairs, critical, sequence };
}

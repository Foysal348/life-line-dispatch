import { describe, expect, it } from 'vitest';
import { analyzeCriticalRoads, analyzeInfrastructure, analyzeRepairs } from '../../src/engines/infrastructure';
import { analyzeCampCoverage } from '../../src/engines/coverage';
import { baselineScenario } from '../../src/engines/accessibility';
import { network, road } from './fixtures';

describe('infrastructure and camp analysis', () => {
  it('finds a pair that restores access only when both roads reopen', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 2, 3), road(3, 3, 4),
    ], [['H0', 0]], [['A0', 100, 4]]);
    const scenario = baselineScenario({ closedRoads: [0, 1] });
    const result = analyzeRepairs(data, scenario, 2);
    expect(result.single.every((item) => item.gainPopulation === 0)).toBe(true);
    expect(new Set(result.pairs[0].roadIds)).toEqual(new Set([0, 1]));
    expect(result.pairs[0].gainPopulation).toBe(100);
    expect(result.pairsSearched).toBe(1);
  });

  it('builds a joint first step when no single road restores access', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 2, 3), road(3, 3, 4),
    ], [['H0', 0]], [['A0', 100, 4]]);
    const result = analyzeInfrastructure(data, baselineScenario({ closedRoads: [0, 1] }));
    expect(result.sequence[0].cumulativeGain).toBe(100);
    expect(result.sequence[0].roadIds).toHaveLength(2);
  });

  it('measures population loss for a critical road closure', () => {
    const data = network([road(0, 0, 1, 100, { bridge: true })], [['H0', 0]], [['A0', 100, 1]]);
    const result = analyzeCriticalRoads(data, baselineScenario());
    expect(result[0].populationCut).toBe(100);
  });

  it('includes pedestrian-only connections in walking repair analysis without claiming safety', () => {
    const data = network([
      road(0, 0, 1, 100, { kind: 'footway', motor: false }),
    ], [['H0', 0]], [['A0', 40, 1]]);
    const result = analyzeRepairs(data, baselineScenario({ vehicle: 'foot', closedRoads: [0] }), 1);
    expect(result.single[0].gainPopulation).toBe(40);
  });

  it('measures community-to-camp direction on an asymmetric graph', () => {
    const candidate = [{ id: 'C0', name: 'Candidate', junction: 0, suitability: 'pending-verification' as const }];
    const outbound = network([road(0, 0, 1, 100, { oneWay: 'forward' })], [['H0', 2]], [['A0', 50, 1]]);
    expect(analyzeCampCoverage(outbound, baselineScenario(), candidate, 100)[0].incrementalPopulation).toBe(0);
    const inbound = network([road(0, 1, 0, 100, { oneWay: 'forward' })], [['H0', 2]], [['A0', 50, 1]]);
    expect(analyzeCampCoverage(inbound, baselineScenario(), candidate, 100)[0].incrementalPopulation).toBe(50);
  });

  it('counts each population area once and excludes existing coverage from camps', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 2, 3),
    ], [['H0', 0]], [['A0', 100, 1], ['A1', 50, 3]]);
    const scenario = baselineScenario({ closedRoads: [1] });
    const result = analyzeCampCoverage(data, scenario, [{ id: 'C0', name: 'Candidate', junction: 3, suitability: 'pending-verification' }], 150);
    expect(result[0].incrementalPopulation).toBe(50);
    expect(result[0].incrementalAreas).toBe(1);
  });
});

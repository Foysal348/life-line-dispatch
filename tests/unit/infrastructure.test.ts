import { describe, expect, it } from 'vitest';
import { analyzeRepairs } from '../../src/engines/infrastructure';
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
    expect(result.pairs[0].roadIds).toEqual([0, 1]);
    expect(result.pairs[0].gainPopulation).toBe(100);
    expect(result.pairsSearched).toBe(1);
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

import { describe, expect, it } from 'vitest';
import { computeAccessibility, baselineScenario } from '../../src/engines/accessibility';
import { parseNetwork } from '../../src/data/network';
import { network } from './fixtures';

function compact() {
  return {
    version: 1, district: 'Feni', bbox: [91, 22, 92, 23], flagOrder: ['sat_peak', 'dem_peak', 'sat_late', 'dem_late', 'dep_peak', 'dep_late'],
    names: [], kinds: ['residential'], junctionCount: 2,
    roads: [[0, 1, 0, -1, 0, 100, 0, 1, [9100000, 2200000, 100, 100]]],
    hospitals: [['H0', 'Hospital', 'district', 91, 22, 0]],
    areas: [['A0', 100, 91, 22, 'Test', 1, [9100000, 2200000, 9100100, 2200000, 9100000, 2200100]]],
    provenance: {},
  };
}

describe('input and empty-state resilience', () => {
  it('handles an empty analysis dataset without fabricating access', () => {
    const data = network([], [], []);
    const result = computeAccessibility(data, baselineScenario());
    expect(result.summary.totalPopulation).toBe(0);
    expect(result.summary.reachablePopulation).toBe(0);
  });
  it('rejects unsupported versions, invalid coordinates, and duplicate identifiers', () => {
    expect(() => parseNetwork({ ...compact(), version: 2 } as never)).toThrow('Unsupported');
    const invalid = compact(); invalid.roads[0][8] = [9100000, 2200000, 100, 100];
    invalid.roads[0][8][0] = 99900000;
    expect(() => parseNetwork(invalid as never)).toThrow('invalid coordinates');
    const duplicate = compact(); duplicate.areas = [duplicate.areas[0], duplicate.areas[0]];
    expect(() => parseNetwork(duplicate as never)).toThrow('Duplicate population-area');
  });
});

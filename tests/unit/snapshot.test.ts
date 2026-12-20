import { describe, expect, it } from 'vitest';
import { parseSnapshot, snapshotConflict } from '../../src/domain/snapshot';
import { baselineScenario } from '../../src/engines/accessibility';

const valid = {
  format: 'life-line-dispatch-snapshot', version: 1, exportedAt: '2026-12-20T00:00:00.000Z',
  scenario: baselineScenario(), incidents: [], resources: [], assignments: [], activity: [],
};

describe('snapshot safety', () => {
  it('accepts a valid versioned snapshot', () => { expect(parseSnapshot(JSON.stringify(valid)).version).toBe(1); });
  it('rejects malformed JSON and invalid values', () => {
    expect(() => parseSnapshot('{')).toThrow('valid JSON');
    expect(() => parseSnapshot(JSON.stringify({ ...valid, scenario: { ...valid.scenario, vehicle: 'aircraft' } }))).toThrow('validation failed');
  });
  it('detects conflicting versions of the same scenario', () => {
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), baselineScenario({ closedRoads: [1] }))).toBe(true);
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), baselineScenario())).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { parseSnapshot, snapshotConflict, type Snapshot } from '../../src/domain/snapshot';
import { baselineScenario } from '../../src/engines/accessibility';

const valid = {
  format: 'life-line-dispatch-snapshot', version: 1, exportedAt: '2026-12-20T00:00:00.000Z',
  dataset: { district: 'Feni', version: 1, sourceSha256: 'a'.repeat(64) },
  scenario: baselineScenario(), incidents: [], resources: [], assignments: [], activity: [],
};

describe('snapshot safety', () => {
  it('accepts a valid versioned snapshot', () => { expect(parseSnapshot(JSON.stringify(valid)).version).toBe(1); });
  it('rejects malformed JSON and invalid values', () => {
    expect(() => parseSnapshot('{')).toThrow('valid JSON');
    expect(() => parseSnapshot(JSON.stringify({ ...valid, scenario: { ...valid.scenario, vehicle: 'aircraft' } }))).toThrow('validation failed');
  });
  it('rejects duplicate entities and missing assignment relationships', () => {
    const incident = { id: 'I1', title: 'Need', areaId: 'A', junction: null, population: 1, urgency: 3, createdAt: '2026-12-20T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'waiting', verified: true, source: 'manual' };
    const resource = { id: 'R1', name: 'Team', type: 'medical', junction: 0, capacity: 2, capabilities: [], available: true, simulated: true };
    const assignment = { id: 'X1', incidentId: 'missing', resourceId: 'R1', status: 'assigned', assignedAt: '2026-12-20T00:00:00.000Z' };
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [incident, incident] }))).toThrow('Duplicate incident');
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [incident], resources: [resource], assignments: [assignment] }))).toThrow('missing incident');
  });

  it('rejects active resource conflicts and contradictory road state', () => {
    const incident = { id: 'I1', title: 'Need', areaId: 'A', junction: null, population: 1, urgency: 3, createdAt: '2026-12-20T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'assigned', verified: true, source: 'manual' };
    const resource = { id: 'R1', name: 'Team', type: 'medical', junction: 0, capacity: 2, capabilities: [], available: false, simulated: true };
    const assignments = [0, 1].map((index) => ({ id: `X${index}`, incidentId: 'I1', resourceId: 'R1', status: 'assigned', assignedAt: '2026-12-20T00:00:00.000Z' }));
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [incident], resources: [resource], assignments }))).toThrow('conflicting active resource');
    expect(() => parseSnapshot(JSON.stringify({ ...valid, scenario: { ...valid.scenario, closedRoads: [1], reopenedRoads: [1] } }))).toThrow('closed and reopened');
  });

  it('rejects lifecycle disagreement, unavailable terminal resources, and incomplete histories', () => {
    const incident = { id: 'I1', title: 'Need', areaId: 'A', junction: null, population: 1, urgency: 3, createdAt: '2026-12-20T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'waiting', verified: true, source: 'manual' };
    const resource = { id: 'R1', name: 'Team', type: 'medical', junction: 0, capacity: 2, capabilities: [], available: false, simulated: true };
    const assignment = { id: 'X1', incidentId: 'I1', resourceId: 'R1', status: 'assigned', assignedAt: '2026-12-20T00:00:00.000Z' };
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [incident], resources: [resource], assignments: [assignment] }))).toThrow('incident status');
    const resolved = { ...assignment, status: 'resolved', resolvedAt: '2026-12-20T01:00:00.000Z' };
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [{ ...incident, status: 'resolved' }], resources: [resource], assignments: [resolved] }))).toThrow('Departure timestamp');
    const arrived = { ...assignment, status: 'arrived', arrivedAt: '2026-12-20T01:00:00.000Z' };
    expect(() => parseSnapshot(JSON.stringify({ ...valid, incidents: [{ ...incident, status: 'assigned' }], resources: [resource], assignments: [arrived] }))).toThrow('Departure timestamp');
  });

  it('validates optional collection uniqueness and operational conflicts', () => {
    const communities = [0, 1].map(() => ({ areaId: 'A', lastContactHours: 0, sosReceived: false, assistanceReceived: false, assigned: false, conflictingReports: false, simulated: true }));
    expect(() => parseSnapshot(JSON.stringify({ ...valid, communities }))).toThrow('Duplicate community area');
    const current = { ...valid, incidents: [{ id: 'I-new', title: 'New work', areaId: 'A', junction: null, population: 1, urgency: 2, createdAt: '2026-12-20T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'draft', verified: false, source: 'manual' }] };
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), valid.scenario, current as Snapshot)).toBe(true);
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), valid.scenario, valid)).toBe(false);
  });

  it('accepts a zero reported-person count without breaking reimport', () => {
    const incident = { id: 'I0', title: 'Zero report', areaId: 'A', junction: null, population: 1, urgency: 1, createdAt: '2026-12-20T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'draft', verified: false, source: 'local-parser', reportedPeople: 0 };
    expect(parseSnapshot(JSON.stringify({ ...valid, incidents: [incident] })).incidents[0].reportedPeople).toBe(0);
  });

  it('detects conflicting versions of the same scenario', () => {
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), baselineScenario({ closedRoads: [1] }))).toBe(true);
    expect(snapshotConflict(parseSnapshot(JSON.stringify(valid)), baselineScenario())).toBe(false);
  });
});

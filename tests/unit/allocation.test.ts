import { describe, expect, it } from 'vitest';
import { recommendAllocations, type Incident, type Resource } from '../../src/engines/allocation';

const incident = (id: string, urgency: Incident['urgency'], createdAt: string, population = 100): Incident => ({
  id, title: id, areaId: 'A', junction: 1, population, urgency, createdAt, previousAssistance: false,
  requiredCapabilities: ['medical'], status: 'waiting', verified: true, source: 'simulated',
});
const resource = (id: string, capabilities = ['medical']): Resource => ({
  id, name: id, type: 'medical', junction: 0, capacity: 4, capabilities, available: true, simulated: true,
});

describe('allocation recommendations', () => {
  it('uses verified urgency and never recommends one resource twice', () => {
    const result = recommendAllocations([
      incident('low', 2, '2024-08-24T10:00:00.000Z'), incident('high', 5, '2024-08-24T10:00:00.000Z'),
    ], [resource('R1'), resource('R2')], Date.parse('2024-08-24T12:00:00.000Z'));
    expect(result[0].incidentId).toBe('high');
    expect(new Set(result.map((item) => item.resourceId)).size).toBe(2);
  });

  it('allows waiting time to raise a smaller community in the queue', () => {
    const result = recommendAllocations([
      incident('large-new', 3, '2024-08-24T11:00:00.000Z', 10000),
      incident('small-waiting', 3, '2024-08-20T11:00:00.000Z', 10),
    ], [resource('R1'), resource('R2')], Date.parse('2024-08-24T12:00:00.000Z'));
    expect(result[0].incidentId).toBe('small-waiting');
  });

  it('does not recommend incompatible or unverified requests', () => {
    const unverified = { ...incident('draft', 5, '2024-08-24T10:00:00.000Z'), verified: false };
    expect(recommendAllocations([unverified], [resource('R1')])).toEqual([]);
    expect(recommendAllocations([incident('wrong', 5, '2024-08-24T10:00:00.000Z')], [resource('R1', ['relief'])])).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { recommendAllocations, waitingHoursForIncident, type Incident, type Resource } from '../../src/engines/allocation';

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

  it('selects the nearest feasible compatible resource rather than the first one', () => {
    const request = incident('nearest', 4, '2024-08-24T10:00:00.000Z');
    const distances = { R1: new Float64Array([0, 9000]), R2: new Float64Array([0, 500]) };
    const result = recommendAllocations([request], [resource('R1'), resource('R2')], Date.parse('2024-08-24T12:00:00.000Z'), distances);
    expect(result[0].resourceId).toBe('R2');
    expect(result[0].distanceM).toBe(500);
  });

  it('requires a road route for ambulances but not for boats', () => {
    const request = { ...incident('route', 4, '2024-08-24T10:00:00.000Z'), requiredCapabilities: ['water-rescue'] };
    const ambulance = { ...resource('road-resource'), type: 'ambulance' as const, capabilities: ['water-rescue'] };
    const boat = { ...resource('boat-resource'), type: 'boat' as const, capabilities: ['water-rescue'] };
    const distances = { 'road-resource': new Float64Array([0, Number.POSITIVE_INFINITY]), 'boat-resource': new Float64Array([0, Number.POSITIVE_INFINITY]) };
    const result = recommendAllocations([request], [ambulance, boat], Date.parse('2024-08-24T12:00:00.000Z'), distances);
    expect(result).toHaveLength(1);
    expect(result[0].resourceId).toBe('boat-resource');
    expect(result[0].explanation.join(' ')).toContain('navigability is not inferred');
  });

  it('accrues waiting time for current manual incidents while keeping simulated incidents deterministic', () => {
    const current = { ...incident('current', 3, '2026-12-20T00:00:00.000Z'), source: 'manual' as const };
    expect(waitingHoursForIncident(current, Date.parse('2026-12-20T04:00:00.000Z'))).toBe(4);
    const simulated = incident('simulated', 3, '2024-08-24T10:00:00.000Z');
    expect(waitingHoursForIncident(simulated, Date.parse('2026-12-20T04:00:00.000Z'))).toBe(2);
  });

  it('does not recommend incompatible or unverified requests', () => {
    const unverified = { ...incident('draft', 5, '2024-08-24T10:00:00.000Z'), verified: false };
    expect(recommendAllocations([unverified], [resource('R1')])).toEqual([]);
    expect(recommendAllocations([incident('wrong', 5, '2024-08-24T10:00:00.000Z')], [resource('R1', ['relief'])])).toEqual([]);
  });
});

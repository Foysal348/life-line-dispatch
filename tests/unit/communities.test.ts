import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { communitySectorId, deriveCommunityResponse, prioritizeCommunities } from '../../src/engines/communities';
import type { Assignment } from '../../src/domain/operations';
import type { Incident } from '../../src/engines/allocation';
import { parseNetwork } from '../../src/data/network';
import { computeAccessibility, baselineScenario } from '../../src/engines/accessibility';
import type { CommunityRecord } from '../../src/data/simulation';
import { network, road } from './fixtures';

describe('community verification priorities', () => {
  it('generates unique descriptive sector IDs for every packaged area', () => {
    const data = parseNetwork(JSON.parse(readFileSync('public/data/feni.json', 'utf8')));
    const sectors = data.areas.map((area) => communitySectorId(area.id));
    expect(new Set(sectors).size).toBe(data.areas.length);
  });

  it('explains missing SOS without treating it as an emergency conclusion', () => {
    const data = network([road(0, 0, 1)], [['H0', 0]], [['A0', 100, 1]]);
    const record: CommunityRecord = { areaId: 'A0', lastContactHours: 48, sosReceived: false, assistanceReceived: false, assigned: false, conflictingReports: true, simulated: true };
    const result = prioritizeCommunities(data, computeAccessibility(data, baselineScenario()), [record]);
    expect(result[0].reasons).toContain('No SOS received; this is not evidence of safety or danger');
    expect(result[0].reasons).toContain('Conflicting reports need review');
    expect(result[0].score).toBeGreaterThan(0);
  });

  it('synchronizes multiple incident assignments without confirming assistance on assignment', () => {
    const incidents = ['I1', 'I2'].map((id): Incident => ({ id, title: id, areaId: 'A0', junction: 1, population: 100, urgency: 3, createdAt: '2024-01-01T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status: 'waiting', verified: true, source: 'manual' }));
    const assignment = (id: string, incidentId: string, status: Assignment['status']): Assignment => ({ id, incidentId, resourceId: `R-${id}`, status, assignedAt: '2024-01-01T00:00:00.000Z', resolvedAt: status === 'resolved' ? '2024-01-01T01:00:00.000Z' : undefined });
    expect(deriveCommunityResponse('A0', incidents, [assignment('1', 'I1', 'assigned')])).toMatchObject({ status: 'assigned', assistanceReceived: false });
    expect(deriveCommunityResponse('A0', incidents, [assignment('1', 'I1', 'arrived')])).toMatchObject({ status: 'arrived', assistanceReceived: false });
    expect(deriveCommunityResponse('A0', [{ ...incidents[0], status: 'resolved' }], [assignment('1', 'I1', 'resolved')])).toMatchObject({ status: 'resolved', assistanceReceived: true });
    expect(deriveCommunityResponse('A0', incidents, [assignment('1', 'I1', 'resolved'), assignment('2', 'I2', 'departed')])).toMatchObject({ status: 'en-route', assistanceReceived: true });
    expect(deriveCommunityResponse('A0', incidents, [assignment('1', 'I1', 'cancelled')])).toMatchObject({ status: 'cancelled', assistanceReceived: false });
  });

  it('does not let historical resolution hide a newer waiting or cancelled need', () => {
    const base = (id: string, status: Incident['status']): Incident => ({ id, title: id, areaId: 'A0', junction: 1, population: 100, urgency: 3, createdAt: '2024-01-01T00:00:00.000Z', previousAssistance: false, requiredCapabilities: [], status, verified: true, source: 'manual' });
    const history: Assignment[] = [{ id: 'old', incidentId: 'old', resourceId: 'R1', status: 'resolved', assignedAt: '2024-01-01T00:00:00.000Z', departedAt: '2024-01-01T00:10:00.000Z', arrivedAt: '2024-01-01T00:20:00.000Z', resolvedAt: '2024-01-01T00:30:00.000Z' }];
    const waiting = deriveCommunityResponse('A0', [base('old', 'resolved'), base('new', 'waiting')], history);
    expect(waiting).toMatchObject({ status: 'unassigned', hasUnassignedNeed: true, assistanceReceived: true });
    const cancelled = deriveCommunityResponse('A0', [base('old', 'resolved'), base('new', 'waiting')], [...history, { id: 'newer', incidentId: 'new', resourceId: 'R2', status: 'cancelled', assignedAt: '2024-01-01T01:00:00.000Z', cancelledAt: '2024-01-01T01:10:00.000Z' }]);
    expect(cancelled).toMatchObject({ status: 'cancelled', hasUnassignedNeed: true, assistanceReceived: true });
    const data = network([road(0, 0, 1)], [['H0', 0]], [['A0', 100, 1]]);
    const record: CommunityRecord = { areaId: 'A0', lastContactHours: 1, sosReceived: false, assistanceReceived: false, assigned: false, conflictingReports: false, simulated: true };
    const priorities = prioritizeCommunities(data, computeAccessibility(data, baselineScenario()), [record], [base('new', 'waiting')], [{ id: 'cancelled', incidentId: 'new', resourceId: 'R', status: 'cancelled', assignedAt: '2024-01-01T00:00:00.000Z', cancelledAt: '2024-01-01T01:00:00.000Z' }]);
    expect(priorities[0].factors.some((factor) => factor.key === 'cancelled')).toBe(true);
  });
});

import { z } from 'zod';
import type { Incident, Resource } from '../engines/allocation';
import type { NetworkData, Scenario } from '../data/types';
import type { Activity, Assignment } from './operations';
import type { CommunityRecord, RiverObservation } from '../data/simulation';

const scenarioSchema = z.object({
  id: z.string().min(1).max(100), name: z.string().min(1).max(160),
  floodFlag: z.enum(['sat_peak', 'dem_peak', 'sat_late', 'dem_late', 'dep_peak', 'dep_late']).nullable(),
  closedRoads: z.array(z.number().int().nonnegative()).max(20000),
  reopenedRoads: z.array(z.number().int().nonnegative()).max(20000),
  limitedRoads: z.array(z.number().int().nonnegative()).max(20000),
  hospitalStatuses: z.record(z.string(), z.enum(['operational', 'limited', 'overloaded', 'inaccessible', 'unavailable', 'unknown'])),
  vehicle: z.enum(['ambulance', 'rescue', 'engineering', 'relief', 'foot']),
  mode: z.enum(['historical-simulation', 'user-defined']),
});

const incidentSchema = z.object({
  id: z.string().min(1), title: z.string().min(1).max(300), areaId: z.string().min(1), junction: z.number().int().nonnegative().nullable(),
  population: z.number().int().nonnegative().max(100_000_000), urgency: z.number().int().min(1).max(5), createdAt: z.iso.datetime(),
  previousAssistance: z.boolean(), requiredCapabilities: z.array(z.string().min(1)).max(20),
  status: z.enum(['draft', 'waiting', 'assigned', 'resolved', 'cancelled']), verified: z.boolean(),
  source: z.enum(['simulated', 'manual', 'local-parser', 'ai-assisted', 'ai-reviewed']),
  reportedPeople: z.number().int().nonnegative().max(100_000_000).optional(), locationLabel: z.string().max(300).optional(),
  damage: z.array(z.string().max(100)).max(20).optional(), verifiedAt: z.iso.datetime().optional(),
});

const resourceSchema = z.object({
  id: z.string().min(1), name: z.string().min(1).max(200), type: z.enum(['boat', 'ambulance', 'medical', 'volunteer', 'engineering', 'relief']),
  junction: z.number().int().nonnegative(), capacity: z.number().int().positive().max(100000), capabilities: z.array(z.string().min(1)).max(30),
  available: z.boolean(), simulated: z.boolean(),
});

const timestamp = (value: string | undefined) => value ? Date.parse(value) : undefined;
const assignmentSchema = z.object({
  id: z.string().min(1), incidentId: z.string().min(1), resourceId: z.string().min(1),
  status: z.enum(['assigned', 'departed', 'arrived', 'resolved', 'cancelled']), assignedAt: z.iso.datetime(),
  departedAt: z.iso.datetime().optional(), arrivedAt: z.iso.datetime().optional(), resolvedAt: z.iso.datetime().optional(), cancelledAt: z.iso.datetime().optional(),
}).superRefine((assignment, context) => {
  const fail = (message: string) => context.addIssue({ code: 'custom', message });
  if (assignment.status === 'assigned' && (assignment.departedAt || assignment.arrivedAt || assignment.resolvedAt || assignment.cancelledAt)) fail('Assigned record contains later-state timestamps');
  if (['departed', 'arrived', 'resolved'].includes(assignment.status) && !assignment.departedAt) fail('Departure timestamp is required by this lifecycle state');
  if (['arrived', 'resolved'].includes(assignment.status) && !assignment.arrivedAt) fail('Arrival timestamp is required by this lifecycle state');
  if (assignment.status === 'resolved' && !assignment.resolvedAt) fail('Resolution timestamp is required');
  if (assignment.status === 'cancelled' && !assignment.cancelledAt) fail('Cancellation timestamp is required');
  if (assignment.status !== 'cancelled' && assignment.cancelledAt) fail('Non-cancelled record contains a cancellation timestamp');
  if (assignment.status !== 'resolved' && assignment.resolvedAt) fail('Non-resolved record contains a resolution timestamp');
  if (assignment.status === 'departed' && assignment.arrivedAt) fail('Departed record contains an arrival timestamp');
  if (['assigned', 'departed'].includes(assignment.status) && assignment.arrivedAt) fail('Pre-arrival record contains an arrival timestamp');
  const ordered = [timestamp(assignment.assignedAt), timestamp(assignment.departedAt), timestamp(assignment.arrivedAt), timestamp(assignment.resolvedAt), timestamp(assignment.cancelledAt)].filter((value): value is number => value !== undefined);
  if (ordered.some((value, index) => index > 0 && value < ordered[index - 1])) fail('Assignment timestamps are not chronological');
});

const activitySchema = z.object({ id: z.string().min(1), timestamp: z.iso.datetime(), action: z.string().min(1).max(200), detail: z.string().max(2000) });
const communitySchema = z.object({ areaId: z.string(), lastContactHours: z.number().nonnegative().max(100000), sosReceived: z.boolean(), assistanceReceived: z.boolean(), assigned: z.boolean(), conflictingReports: z.boolean(), simulated: z.literal(true) });
const observationSchema = z.object({ id: z.string(), station: z.string().min(1).max(200), levelM: z.number().nonnegative().max(1000), observedAt: z.iso.datetime(), source: z.literal('manual') });

export const snapshotSchema = z.object({
  format: z.literal('life-line-dispatch-snapshot'), version: z.literal(1), exportedAt: z.iso.datetime(),
  dataset: z.object({ district: z.literal('Feni'), version: z.literal(1), sourceSha256: z.string().regex(/^[a-f0-9]{64}$/) }),
  scenario: scenarioSchema, incidents: z.array(incidentSchema).max(5000), resources: z.array(resourceSchema).max(1000),
  assignments: z.array(assignmentSchema).max(10000), activity: z.array(activitySchema).max(20000),
  communities: z.array(communitySchema).max(5000).optional(), observations: z.array(observationSchema).max(10000).optional(),
  savedScenarios: z.array(scenarioSchema).max(200).optional(),
});

export interface Snapshot {
  format: 'life-line-dispatch-snapshot'; version: 1; exportedAt: string;
  dataset: { district: 'Feni'; version: 1; sourceSha256: string };
  scenario: Scenario; incidents: Incident[]; resources: Resource[]; assignments: Assignment[]; activity: Activity[];
  communities?: CommunityRecord[]; observations?: RiverObservation[]; savedScenarios?: Scenario[];
}

export class SnapshotError extends Error {
  constructor(message: string, public readonly code: string) { super(message); this.name = 'SnapshotError'; }
}

function unique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) throw new SnapshotError(`Duplicate ${label} identifiers`, 'duplicate-ids');
}

function validateScenario(scenario: Scenario, network?: NetworkData): void {
  for (const key of ['closedRoads', 'reopenedRoads', 'limitedRoads'] as const) unique(scenario[key].map(String), key);
  if (scenario.closedRoads.some((id) => scenario.reopenedRoads.includes(id))) throw new SnapshotError('A road cannot be manually closed and reopened simultaneously', 'road-conflict');
  if (!network) return;
  const hospitalIds = new Set(network.hospitals.map((hospital) => hospital.id));
  for (const roadId of [...scenario.closedRoads, ...scenario.reopenedRoads, ...scenario.limitedRoads]) {
    if (roadId >= network.roads.length) throw new SnapshotError('Scenario references an unknown road', 'road-reference');
  }
  for (const hospitalId of Object.keys(scenario.hospitalStatuses)) if (!hospitalIds.has(hospitalId)) throw new SnapshotError('Scenario references an unknown hospital', 'hospital-reference');
}

function validateOperationalConsistency(snapshot: Snapshot): void {
  const incidents = new Map(snapshot.incidents.map((item) => [item.id, item]));
  const resources = new Map(snapshot.resources.map((item) => [item.id, item]));
  const activeResources = new Set<string>();
  const activeIncidents = new Set<string>();
  const byIncident = new Map<string, Assignment[]>();
  for (const assignment of snapshot.assignments) {
    const incident = incidents.get(assignment.incidentId);
    if (!incident || !resources.has(assignment.resourceId)) throw new SnapshotError('Assignment references a missing incident or resource', 'missing-assignment-entity');
    byIncident.set(assignment.incidentId, [...(byIncident.get(assignment.incidentId) ?? []), assignment]);
    if (['assigned', 'departed', 'arrived'].includes(assignment.status)) {
      if (activeResources.has(assignment.resourceId)) throw new SnapshotError('Snapshot contains conflicting active resource assignments', 'resource-conflict');
      if (activeIncidents.has(assignment.incidentId)) throw new SnapshotError('Snapshot contains conflicting active incident assignments', 'incident-conflict');
      activeResources.add(assignment.resourceId); activeIncidents.add(assignment.incidentId);
      if (incident.status !== 'assigned' || !incident.verified) throw new SnapshotError('Active assignment does not match incident status', 'incident-lifecycle-conflict');
    }
  }
  for (const resource of snapshot.resources) {
    if (activeResources.has(resource.id) === resource.available) throw new SnapshotError('Resource availability does not match active assignments', 'availability-conflict');
  }
  for (const incident of snapshot.incidents) {
    const history = byIncident.get(incident.id) ?? [];
    if (!history.length && incident.status === 'assigned') throw new SnapshotError('Assigned incident has no active assignment', 'incident-lifecycle-conflict');
    if (activeIncidents.has(incident.id)) continue;
    const latest = [...history].sort((a, b) => {
      const aTime = a.resolvedAt ?? a.cancelledAt ?? a.arrivedAt ?? a.departedAt ?? a.assignedAt;
      const bTime = b.resolvedAt ?? b.cancelledAt ?? b.arrivedAt ?? b.departedAt ?? b.assignedAt;
      return Date.parse(aTime) - Date.parse(bTime);
    }).at(-1);
    if (latest?.status === 'resolved' && incident.status !== 'resolved') throw new SnapshotError('Resolved assignment does not match incident status', 'incident-lifecycle-conflict');
    if (latest?.status === 'cancelled' && incident.status !== 'waiting') throw new SnapshotError('Cancelled assignment must return the incident to waiting', 'incident-lifecycle-conflict');
  }
}

export function parseSnapshot(text: string, network?: NetworkData): Snapshot {
  if (text.length > 10_000_000) throw new SnapshotError('Snapshot exceeds the 10 MB safety limit', 'too-large');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new SnapshotError('Snapshot is not valid JSON', 'invalid-json'); }
  const result = snapshotSchema.safeParse(value);
  if (!result.success) throw new SnapshotError(`Snapshot validation failed: ${result.error.issues[0].message}`, 'invalid-schema');
  const snapshot = result.data as Snapshot;
  unique(snapshot.incidents.map((item) => item.id), 'incident');
  unique(snapshot.resources.map((item) => item.id), 'resource');
  unique(snapshot.assignments.map((item) => item.id), 'assignment');
  unique(snapshot.activity.map((item) => item.id), 'activity');
  unique((snapshot.communities ?? []).map((item) => item.areaId), 'community area');
  unique((snapshot.observations ?? []).map((item) => item.id), 'observation');
  unique((snapshot.savedScenarios ?? []).map((item) => item.id), 'saved scenario');
  validateScenario(snapshot.scenario, network);
  for (const scenario of snapshot.savedScenarios ?? []) validateScenario(scenario, network);
  validateOperationalConsistency(snapshot);
  if (network) {
    const sourceSha256 = String(network.provenance.sourceSha256 ?? '');
    if (snapshot.dataset.sourceSha256 !== sourceSha256) throw new SnapshotError('Snapshot was created for a different dataset version', 'dataset-mismatch');
    const areaById = new Map(network.areas.map((area) => [area.id, area]));
    const validJunction = (junction: number | null) => junction === null || junction >= 0 && junction < network.junctions.length;
    for (const incident of snapshot.incidents) {
      const area = areaById.get(incident.areaId);
      if (!area || !validJunction(incident.junction) || incident.junction !== area.junction || incident.population !== area.population) throw new SnapshotError('Incident geographic reference does not match the dataset', 'incident-reference');
    }
    for (const resource of snapshot.resources) if (!validJunction(resource.junction) || resource.junction === null) throw new SnapshotError('Resource has an invalid geographic reference', 'resource-reference');
    for (const community of snapshot.communities ?? []) if (!areaById.has(community.areaId)) throw new SnapshotError('Community references a missing area', 'community-reference');
  }
  return snapshot;
}

type OperationalState = Pick<Snapshot, 'incidents' | 'resources' | 'assignments' | 'activity'> & Partial<Pick<Snapshot, 'communities' | 'observations' | 'savedScenarios'>>;

export function snapshotConflict(snapshot: Snapshot, currentScenario: Scenario, currentOperations?: OperationalState): boolean {
  if (snapshot.scenario.id === currentScenario.id && JSON.stringify(snapshot.scenario) !== JSON.stringify(currentScenario)) return true;
  if (!currentOperations) return false;
  return (['incidents', 'resources', 'assignments', 'activity', 'communities', 'observations', 'savedScenarios'] as const)
    .some((key) => JSON.stringify(snapshot[key] ?? []) !== JSON.stringify(currentOperations[key] ?? []));
}

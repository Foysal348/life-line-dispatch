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
  reportedPeople: z.number().int().positive().max(100_000_000).optional(), locationLabel: z.string().max(300).optional(),
  damage: z.array(z.string().max(100)).max(20).optional(), verifiedAt: z.iso.datetime().optional(),
});

const resourceSchema = z.object({
  id: z.string().min(1), name: z.string().min(1).max(200), type: z.enum(['boat', 'ambulance', 'medical', 'volunteer', 'engineering', 'relief']),
  junction: z.number().int().nonnegative(), capacity: z.number().int().positive().max(100000), capabilities: z.array(z.string().min(1)).max(30),
  available: z.boolean(), simulated: z.boolean(),
});

const assignmentSchema = z.object({
  id: z.string().min(1), incidentId: z.string().min(1), resourceId: z.string().min(1),
  status: z.enum(['assigned', 'departed', 'arrived', 'resolved', 'cancelled']), assignedAt: z.iso.datetime(),
  departedAt: z.iso.datetime().optional(), arrivedAt: z.iso.datetime().optional(), resolvedAt: z.iso.datetime().optional(), cancelledAt: z.iso.datetime().optional(),
}).superRefine((assignment, context) => {
  const required: Record<string, string | undefined> = { assigned: undefined, departed: assignment.departedAt, arrived: assignment.arrivedAt, resolved: assignment.resolvedAt, cancelled: assignment.cancelledAt };
  if (assignment.status !== 'assigned' && !required[assignment.status]) context.addIssue({ code: 'custom', message: `${assignment.status} timestamp is required` });
  if (assignment.status === 'assigned' && (assignment.departedAt || assignment.arrivedAt || assignment.resolvedAt || assignment.cancelledAt)) context.addIssue({ code: 'custom', message: 'Assigned record contains later-state timestamps' });
});

const activitySchema = z.object({ id: z.string().min(1), timestamp: z.iso.datetime(), action: z.string().min(1).max(200), detail: z.string().max(2000) });
const communitySchema = z.object({ areaId: z.string(), lastContactHours: z.number().nonnegative().max(100000), sosReceived: z.boolean(), assistanceReceived: z.boolean(), assigned: z.boolean(), conflictingReports: z.boolean(), simulated: z.literal(true) });
const observationSchema = z.object({ id: z.string(), station: z.string().min(1).max(200), levelM: z.number().nonnegative().max(1000), observedAt: z.iso.datetime(), source: z.literal('manual') });

export const snapshotSchema = z.object({
  format: z.literal('life-line-dispatch-snapshot'), version: z.literal(1),
  exportedAt: z.iso.datetime(),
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
  for (const key of ['closedRoads', 'reopenedRoads', 'limitedRoads'] as const) unique(snapshot.scenario[key].map(String), key);
  if (snapshot.scenario.closedRoads.some((id) => snapshot.scenario.reopenedRoads.includes(id))) throw new SnapshotError('A road cannot be manually closed and reopened simultaneously', 'road-conflict');
  const incidentIds = new Set(snapshot.incidents.map((item) => item.id));
  const resourceIds = new Set(snapshot.resources.map((item) => item.id));
  const activeResources = new Set<string>();
  const activeIncidents = new Set<string>();
  for (const assignment of snapshot.assignments) {
    if (!incidentIds.has(assignment.incidentId) || !resourceIds.has(assignment.resourceId)) throw new SnapshotError('Assignment references a missing incident or resource', 'missing-assignment-entity');
    if (['assigned', 'departed', 'arrived'].includes(assignment.status)) {
      if (activeResources.has(assignment.resourceId)) throw new SnapshotError('Snapshot contains conflicting active resource assignments', 'resource-conflict');
      if (activeIncidents.has(assignment.incidentId)) throw new SnapshotError('Snapshot contains conflicting active incident assignments', 'incident-conflict');
      activeResources.add(assignment.resourceId); activeIncidents.add(assignment.incidentId);
    }
  }
  for (const resource of snapshot.resources) {
    if (activeResources.has(resource.id) && resource.available) throw new SnapshotError('Actively assigned resource is marked available', 'availability-conflict');
  }
  if (network) {
    const sourceSha256 = String(network.provenance.sourceSha256 ?? '');
    if (snapshot.dataset.sourceSha256 !== sourceSha256) throw new SnapshotError('Snapshot was created for a different dataset version', 'dataset-mismatch');
    const areaById = new Map(network.areas.map((area) => [area.id, area]));
    const hospitalIds = new Set(network.hospitals.map((hospital) => hospital.id));
    const validJunction = (junction: number | null) => junction === null || junction >= 0 && junction < network.junctions.length;
    for (const roadId of [...snapshot.scenario.closedRoads, ...snapshot.scenario.reopenedRoads, ...snapshot.scenario.limitedRoads]) {
      if (roadId >= network.roads.length) throw new SnapshotError('Scenario references an unknown road', 'road-reference');
    }
    for (const hospitalId of Object.keys(snapshot.scenario.hospitalStatuses)) if (!hospitalIds.has(hospitalId)) throw new SnapshotError('Scenario references an unknown hospital', 'hospital-reference');
    for (const incident of snapshot.incidents) {
      const area = areaById.get(incident.areaId);
      if (!area || !validJunction(incident.junction) || incident.junction !== area.junction || incident.population !== area.population) throw new SnapshotError('Incident geographic reference does not match the dataset', 'incident-reference');
    }
    for (const resource of snapshot.resources) if (!validJunction(resource.junction) || resource.junction === null) throw new SnapshotError('Resource has an invalid geographic reference', 'resource-reference');
    for (const community of snapshot.communities ?? []) if (!areaById.has(community.areaId)) throw new SnapshotError('Community references a missing area', 'community-reference');
  }
  return snapshot;
}

export function snapshotConflict(snapshot: Snapshot, currentScenario: Scenario): boolean {
  return snapshot.scenario.id === currentScenario.id && JSON.stringify(snapshot.scenario) !== JSON.stringify(currentScenario);
}

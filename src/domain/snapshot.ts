import { z } from 'zod';
import type { Incident, Resource } from '../engines/allocation';
import type { Scenario } from '../data/types';

const scenarioSchema = z.object({
  id: z.string().max(100), name: z.string().max(160),
  floodFlag: z.enum(['sat_peak', 'dem_peak', 'sat_late', 'dem_late', 'dep_peak', 'dep_late']).nullable(),
  closedRoads: z.array(z.number().int().nonnegative()).max(20000),
  reopenedRoads: z.array(z.number().int().nonnegative()).max(20000),
  limitedRoads: z.array(z.number().int().nonnegative()).max(20000),
  hospitalStatuses: z.record(z.string(), z.enum(['operational', 'limited', 'overloaded', 'inaccessible', 'unavailable', 'unknown'])),
  vehicle: z.enum(['ambulance', 'rescue', 'engineering', 'relief', 'foot']),
  mode: z.enum(['historical-simulation', 'user-defined']),
});

const incidentSchema = z.object({
  id: z.string(), title: z.string().max(300), areaId: z.string(), junction: z.number().int().nullable(),
  population: z.number().nonnegative(), urgency: z.number().int().min(1).max(5), createdAt: z.string().datetime(),
  previousAssistance: z.boolean(), requiredCapabilities: z.array(z.string()),
  status: z.enum(['draft', 'waiting', 'assigned', 'resolved', 'cancelled']), verified: z.boolean(),
  source: z.enum(['simulated', 'manual', 'ai-reviewed']),
});

const resourceSchema = z.object({
  id: z.string(), name: z.string(), type: z.enum(['boat', 'ambulance', 'medical', 'volunteer', 'engineering', 'relief']),
  junction: z.number().int(), capacity: z.number().positive(), capabilities: z.array(z.string()),
  available: z.boolean(), simulated: z.boolean(),
});

export const snapshotSchema = z.object({
  format: z.literal('life-line-dispatch-snapshot'), version: z.literal(1),
  exportedAt: z.string().datetime(), scenario: scenarioSchema,
  incidents: z.array(incidentSchema).max(5000), resources: z.array(resourceSchema).max(1000),
  assignments: z.array(z.record(z.string(), z.unknown())).max(10000),
  activity: z.array(z.record(z.string(), z.unknown())).max(20000),
});

export interface Snapshot {
  format: 'life-line-dispatch-snapshot'; version: 1; exportedAt: string;
  scenario: Scenario; incidents: Incident[]; resources: Resource[];
  assignments: Array<Record<string, unknown>>; activity: Array<Record<string, unknown>>;
}

export function parseSnapshot(text: string): Snapshot {
  if (text.length > 10_000_000) throw new Error('Snapshot exceeds the 10 MB safety limit');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('Snapshot is not valid JSON'); }
  const result = snapshotSchema.safeParse(value);
  if (!result.success) throw new Error(`Snapshot validation failed: ${result.error.issues[0].message}`);
  return result.data as Snapshot;
}

export function snapshotConflict(snapshot: Snapshot, currentScenario: Scenario): boolean {
  return snapshot.scenario.id === currentScenario.id && JSON.stringify(snapshot.scenario) !== JSON.stringify(currentScenario);
}

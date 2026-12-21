import { openDB } from 'idb';
import type { Incident, Resource } from '../engines/allocation';
import type { Scenario } from './types';
import type { CommunityRecord, RiverObservation } from './simulation';
import type { Activity, Assignment } from '../domain/operations';

export interface PersistedState {
  scenario: Scenario;
  incidents: Incident[];
  resources: Resource[];
  assignments: Assignment[];
  activity: Activity[];
  communities?: CommunityRecord[];
  observations?: RiverObservation[];
  savedScenarios?: Scenario[];
  updatedAt: string;
}

const database = openDB('life-line-dispatch', 1, {
  upgrade(db) { db.createObjectStore('operations'); },
});

let writeQueue: Promise<void> = Promise.resolve();

export async function saveOperations(state: PersistedState): Promise<void> {
  await (await database).put('operations', state, 'current');
}

export function queueOperations(state: PersistedState): Promise<void> {
  const snapshot = structuredClone(state);
  writeQueue = writeQueue.catch(() => undefined).then(() => saveOperations(snapshot));
  return writeQueue;
}

export async function flushOperations(): Promise<void> {
  await writeQueue;
}

export async function loadOperations(): Promise<PersistedState | undefined> {
  return (await database).get('operations', 'current');
}

export async function clearOperations(): Promise<void> {
  await (await database).delete('operations', 'current');
}

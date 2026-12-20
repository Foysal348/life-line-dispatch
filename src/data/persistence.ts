import { openDB } from 'idb';
import type { Incident, Resource } from '../engines/allocation';
import type { Scenario } from './types';

export interface PersistedState {
  scenario: Scenario;
  incidents: Incident[];
  resources: Resource[];
  assignments: unknown[];
  activity: unknown[];
  updatedAt: string;
}

const database = openDB('life-line-dispatch', 1, {
  upgrade(db) { db.createObjectStore('operations'); },
});

export async function saveOperations(state: PersistedState): Promise<void> {
  await (await database).put('operations', state, 'current');
}

export async function loadOperations(): Promise<PersistedState | undefined> {
  return (await database).get('operations', 'current');
}

export async function clearOperations(): Promise<void> {
  await (await database).delete('operations', 'current');
}

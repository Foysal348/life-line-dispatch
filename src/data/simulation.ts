import type { CampCandidate } from '../engines/coverage';
import type { Incident, Resource } from '../engines/allocation';
import type { NetworkData } from './types';

export const SIMULATION_NOW = '2024-08-24T12:00:00.000Z';
export interface RiverObservation { id: string; station: string; levelM: number; observedAt: string; source: 'manual' }

export interface CommunityRecord {
  areaId: string;
  lastContactHours: number;
  sosReceived: boolean;
  assistanceReceived: boolean;
  assigned: boolean;
  conflictingReports: boolean;
  simulated: true;
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index); result = Math.imul(result, 16777619);
  }
  return Math.abs(result);
}

export function createCommunityRecords(network: NetworkData): CommunityRecord[] {
  return network.areas.map((area) => {
    const value = hash(area.id);
    return {
      areaId: area.id, lastContactHours: value % 96, sosReceived: value % 5 === 0,
      assistanceReceived: value % 4 === 0, assigned: value % 7 === 0,
      conflictingReports: value % 13 === 0, simulated: true,
    };
  });
}

export function createSimulatedResources(network: NetworkData): Resource[] {
  const definitions: Array<[Resource['type'], string, number, string[]]> = [
    ['boat', 'Rescue boat', 8, ['water-rescue', 'transport']],
    ['ambulance', 'Ambulance', 4, ['medical-transport', 'road']],
    ['medical', 'Medical team', 6, ['medical', 'triage']],
    ['volunteer', 'Volunteer team', 10, ['verification', 'relief']],
    ['engineering', 'Engineering team', 5, ['repair', 'assessment']],
    ['relief', 'Relief transport', 20, ['relief', 'transport']],
  ];
  return Array.from({ length: 12 }, (_, index) => {
    const [type, label, capacity, capabilities] = definitions[index % definitions.length];
    const area = network.areas[(index * 97 + 20) % network.areas.length];
    return {
      id: `SIM-R${String(index + 1).padStart(2, '0')}`,
      name: `${label} ${Math.floor(index / definitions.length) + 1}`,
      type, junction: area.junction ?? network.hospitals[0].junction,
      capacity, capabilities, available: true, simulated: true,
    };
  });
}

export function createSimulatedIncidents(network: NetworkData): Incident[] {
  const needs = [
    ['Medical access review', ['medical-transport']],
    ['Flood rescue verification', ['water-rescue']],
    ['Field assessment request', ['verification']],
    ['Road damage assessment', ['repair', 'assessment']],
    ['Relief delivery review', ['relief']],
    ['Medical team request', ['medical', 'triage']],
  ] as const;
  return Array.from({ length: 8 }, (_, index) => {
    const area = network.areas[(index * 131 + 40) % network.areas.length];
    const [title, requiredCapabilities] = needs[index % needs.length];
    return {
      id: `SIM-I${String(index + 1).padStart(2, '0')}`,
      title: `${title} ${index + 1}`,
      areaId: area.id, junction: area.junction, population: area.population,
      urgency: (index % 5 + 1) as Incident['urgency'],
      createdAt: new Date(Date.parse(SIMULATION_NOW) - (index + 2) * 3600000).toISOString(),
      previousAssistance: index % 3 === 0, requiredCapabilities: [...requiredCapabilities],
      status: 'waiting', verified: true, source: 'simulated',
    };
  });
}

export function createCampCandidates(network: NetworkData): CampCandidate[] {
  return Array.from({ length: 8 }, (_, index) => {
    const area = network.areas[(index * 149 + 70) % network.areas.length];
    return {
      id: `SIM-C${index + 1}`,
      name: `Simulated candidate ${index + 1} — ${area.upazila}`,
      junction: area.junction ?? network.hospitals[0].junction,
      suitability: index % 3 === 0 ? 'field-verified' : 'pending-verification',
    };
  });
}

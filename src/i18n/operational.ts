import type { MessageKey } from './messages';

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

const capabilityKeys: Record<string, MessageKey> = {
  'water-rescue': 'waterRescue', medical: 'medical', 'medical-transport': 'medicalTransport', relief: 'relief',
  verification: 'verification', repair: 'engineeringRepair', triage: 'triage', transport: 'transport', assessment: 'assessment', road: 'road',
};
const incidentStatusKeys: Record<string, MessageKey> = { draft: 'draft', waiting: 'waiting', assigned: 'assigned', resolved: 'resolved', cancelled: 'cancelled' };
const modeKeys: Record<string, MessageKey> = { 'historical-simulation': 'simulation', 'user-defined': 'userDefined' };
const facilityKindKeys: Record<string, MessageKey> = { district: 'districtFacility', upazila: 'upazilaFacility', specialist: 'specialistFacility', private: 'privateFacility' };
const roadKindKeys: Record<string, MessageKey> = {
  residential: 'roadResidential', unclassified: 'roadUnclassified', path: 'roadPath', service: 'roadService', track: 'roadTrack',
  secondary: 'roadSecondary', tertiary: 'roadTertiary', footway: 'roadFootway', living_street: 'roadLivingStreet', construction: 'roadConstruction',
  steps: 'roadSteps', trunk: 'roadTrunk', trunk_link: 'roadTrunkLink', primary: 'roadPrimary', cycleway: 'roadCycleway', pedestrian: 'roadPedestrian', secondary_link: 'roadSecondaryLink',
};

export function displayCapability(value: string, t: Translate): string { return capabilityKeys[value] ? t(capabilityKeys[value]) : value; }
export function displayIncidentStatus(value: string, t: Translate): string { return incidentStatusKeys[value] ? t(incidentStatusKeys[value]) : value; }
export function displayScenarioMode(value: string, t: Translate): string { return modeKeys[value] ? t(modeKeys[value]) : value; }
export function displayFacilityKind(value: string, t: Translate): string { return facilityKindKeys[value] ? t(facilityKindKeys[value]) : value; }
export function displayRoadKind(value: string, t: Translate): string { return roadKindKeys[value] ? t(roadKindKeys[value]) : value; }

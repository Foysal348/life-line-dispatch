import type { Hospital } from '../data/types';
import type { Language, MessageKey } from './messages';

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

const upazilaKeys: Record<string, MessageKey> = {
  'Feni Sadar': 'locationFeniSadar', Sonagazi: 'locationSonagazi', Fulgazi: 'locationFulgazi',
  Parashuram: 'locationParashuram', Daganbhuiyan: 'locationDaganbhuiyan', Chhagalnaiya: 'locationChhagalnaiya',
};
const hospitalKeys: Record<string, MessageKey> = {
  H0: 'hospitalH0', H4: 'hospitalH4', H8: 'hospitalH8', H9: 'hospitalH9', H10: 'hospitalH10', H11: 'hospitalH11',
};

export function normalizeEnglishPlaceName(value: string): string {
  return value.replace(/\bChagalnaiya\b/g, 'Chhagalnaiya').replace(/\bParshuram\b/g, 'Parashuram');
}

export function displayUpazila(name: string, t: Translate): string {
  const key = upazilaKeys[name];
  return key ? t(key) : name;
}

export function displayHospitalName(hospital: Hospital, language: Language, t: Translate): string {
  const key = hospitalKeys[hospital.id];
  if (language === 'bn' && key) return t(key);
  return normalizeEnglishPlaceName(hospital.name);
}

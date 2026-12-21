import type { NetworkData } from '../data/types';

export interface LocalIncidentDraft {
  summary: string;
  locationCandidate: string | null;
  areaId: string | null;
  eventTime: string | null;
  reportedPeople: number | null;
  damage: string[];
  requiredCapabilities: string[];
  missingFields: string[];
  duplicateCandidateIds: string[];
  contradictoryCandidateIds: string[];
  source: 'local-parser';
}

const aliases: Record<string, string[]> = {
  'Feni Sadar': ['feni sadar', 'feni', '\u09ab\u09c7\u09a8\u09c0 \u09b8\u09a6\u09b0'], Sonagazi: ['sonagazi', '\u09b8\u09cb\u09a8\u09be\u0997\u09be\u099c\u09c0'], Fulgazi: ['fulgazi', '\u09ab\u09c1\u09b2\u0997\u09be\u099c\u09c0'],
  Parashuram: ['parashuram', 'parshuram', '\u09aa\u09b0\u09be\u09b6\u09c1\u09b0\u09be\u09ae'], Daganbhuiyan: ['daganbhuiyan', '\u09a6\u09be\u0997\u09a8\u09ad\u09c1\u0987\u09af\u09bc\u09be'],
  Chhagalnaiya: ['chhagalnaiya', 'chagalnaiya', '\u099b\u09be\u0997\u09b2\u09a8\u09c7\u09af\u09bc\u09be'],
};

function parseNumber(value: string): number {
  const bengaliDigits = '\u09e6\u09e7\u09e8\u09e9\u09ea\u09eb\u09ec\u09ed\u09ee\u09ef';
  const ascii = value.replace(/[\u09e6-\u09ef]/g, (digit) => String(bengaliDigits.indexOf(digit)));
  return Number(ascii);
}

export function extractIncidentLocally(network: NetworkData, text: string): LocalIncidentDraft {
  const normalized = text.toLowerCase();
  const upazila = Object.entries(aliases).find(([, names]) => names.some((name) => normalized.includes(name)))?.[0] ?? null;
  const area = upazila ? network.areas.find((item) => item.upazila === upazila) ?? null : null;
  const peopleMatch = normalized.match(/([\d\u09e6-\u09ef]+)\s*(?:people|persons|residents|people in need|\u099c\u09a8)/i);
  const reportedPeople = peopleMatch ? parseNumber(peopleMatch[1]) : null;
  const damage: string[] = [];
  if (/bridge|\u09b8\u09c7\u09a4\u09c1/i.test(normalized) && /broken|damaged|collapsed|destroyed|\u09ad\u09c7\u0999\u09c7|\u09ad\u09be\u0999\u09be|\u0995\u09cd\u09b7\u09a4\u09bf/i.test(normalized)) damage.push('bridge-damage');
  if (/road|\u09b0\u09be\u09b8\u09cd\u09a4\u09be/i.test(normalized) && /closed|blocked|damaged|cut off|\u09ac\u09a8\u09cd\u09a7|\u0995\u09cd\u09b7\u09a4\u09bf/i.test(normalized)) damage.push('road-disruption');
  const requiredCapabilities = /boat|\u09a8\u09cc\u0995\u09be|\u09a8\u09cc\u0995\u09be\u09b0/i.test(normalized) ? ['water-rescue']
    : /ambulance|medical|\u09b9\u09be\u09b8\u09aa\u09be\u09a4\u09be\u09b2|\u099a\u09bf\u0995\u09bf\u09a4\u09cd\u09b8\u09be/i.test(normalized) ? ['medical']
    : /food|relief|\u09a4\u09cd\u09b0\u09be\u09a3/i.test(normalized) ? ['relief'] : ['verification'];
  return {
    summary: text.trim(), locationCandidate: upazila, areaId: area?.id ?? null, eventTime: null,
    reportedPeople, damage, requiredCapabilities,
    missingFields: [...(area ? [] : ['location-required']), 'event-time-confirmation'],
    duplicateCandidateIds: [], contradictoryCandidateIds: [], source: 'local-parser',
  };
}

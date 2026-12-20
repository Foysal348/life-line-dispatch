import type { AccessResult, NetworkData } from '../data/types';
import type { CommunityRecord } from '../data/simulation';
import type { Incident } from './allocation';
import type { Assignment, CommunityResponseStatus } from '../domain/operations';

export interface ScoreFactor { key: string; label: string; points: number }
export interface CommunityPriority {
  areaId: string;
  sectorId: string;
  score: number;
  category: 'immediate-review' | 'high' | 'routine' | 'monitor';
  factors: ScoreFactor[];
  reasons: string[];
  population: number;
  upazila: string;
  lon: number;
  lat: number;
  responseStatus: CommunityResponseStatus;
  assistanceReceived: boolean;
  lastAssistanceAt: string | null;
  confidence: 'historical-estimate' | 'simulated-operational';
}

export function communitySectorId(areaId: string): string {
  if (!/^[0-9a-f]+$/i.test(areaId)) throw new Error('Invalid canonical H3 identifier');
  return `S-${BigInt(`0x${areaId}`).toString(36).toUpperCase()}`;
}

export function deriveCommunityResponse(areaId: string, incidents: Incident[], assignments: Assignment[]): {
  status: CommunityResponseStatus; assistanceReceived: boolean; lastAssistanceAt: string | null;
} {
  const incidentIds = new Set(incidents.filter((incident) => incident.areaId === areaId).map((incident) => incident.id));
  const related = assignments.filter((assignment) => incidentIds.has(assignment.incidentId));
  const resolved = related.filter((assignment) => assignment.status === 'resolved');
  const lastAssistanceAt = resolved.map((item) => item.resolvedAt).filter(Boolean).sort().at(-1) ?? null;
  if (related.some((item) => item.status === 'arrived')) return { status: 'arrived', assistanceReceived: resolved.length > 0, lastAssistanceAt };
  if (related.some((item) => item.status === 'departed')) return { status: 'en-route', assistanceReceived: resolved.length > 0, lastAssistanceAt };
  if (related.some((item) => item.status === 'assigned')) return { status: 'assigned', assistanceReceived: resolved.length > 0, lastAssistanceAt };
  if (resolved.length) return { status: 'resolved', assistanceReceived: true, lastAssistanceAt };
  if (related.some((item) => item.status === 'cancelled')) return { status: 'cancelled', assistanceReceived: false, lastAssistanceAt: null };
  return { status: 'unassigned', assistanceReceived: false, lastAssistanceAt: null };
}

export function prioritizeCommunities(network: NetworkData, access: AccessResult, records: CommunityRecord[], incidents: Incident[] = [], assignments: Assignment[] = []): CommunityPriority[] {
  const accessByArea = new Map(access.areas.map((item) => [item.areaId, item]));
  const areaById = new Map(network.areas.map((area) => [area.id, area]));
  return records.flatMap((record) => {
    const area = areaById.get(record.areaId);
    const state = accessByArea.get(record.areaId);
    if (!area || !state) return [];
    const response = deriveCommunityResponse(area.id, incidents, assignments);
    const assistanceReceived = record.assistanceReceived || response.assistanceReceived;
    const factors: ScoreFactor[] = [];
    const add = (key: string, label: string, points: number) => { if (points) factors.push({ key, label, points }); };
    add('contact', 'Time since verified contact', Math.min(30, Math.round(record.lastContactHours / 3)));
    if (state.status === 'newly-disconnected') add('access', 'Potential access disruption', 45);
    if (state.status === 'previously-disconnected') add('existing-access', 'Pre-existing road access gap', 20);
    if (state.status === 'no-road' || state.status === 'unknown') add('uncertainty', 'Access information uncertain', 15);
    if (!assistanceReceived) add('assistance', 'No confirmed assistance', 15);
    if (response.status === 'unassigned') add('assignment', 'No assigned team', 8);
    if (response.status === 'cancelled') add('assignment', 'Cancelled assignment needs review', 12);
    if (record.conflictingReports) add('conflict', 'Conflicting reports need review', 18);
    add('population', 'Estimated population factor', Math.round(Math.log10(Math.max(1, area.population)) * 3));
    const score = factors.reduce((sum, factor) => sum + factor.points, 0);
    const category: CommunityPriority['category'] = score >= 100 ? 'immediate-review' : score >= 70 ? 'high' : score >= 40 ? 'routine' : 'monitor';
    const reasons = factors.filter((factor) => factor.key !== 'population').map((factor) => factor.label);
    if (response.status !== 'unassigned') reasons.push(`Response state: ${response.status}`);
    if (!record.sosReceived) reasons.push('No SOS received; this is not evidence of safety or danger');
    return [{
      areaId: area.id, sectorId: communitySectorId(area.id), score,
      category,
      factors, reasons, population: area.population, upazila: area.upazila, lon: area.lon, lat: area.lat,
      responseStatus: response.status, assistanceReceived, lastAssistanceAt: response.lastAssistanceAt,
      confidence: 'simulated-operational' as const,
    }];
  }).sort((a, b) => b.score - a.score || a.areaId.localeCompare(b.areaId));
}

export type ResourceType = 'boat' | 'ambulance' | 'medical' | 'volunteer' | 'engineering' | 'relief';

export interface Incident {
  id: string;
  title: string;
  areaId: string;
  junction: number | null;
  population: number;
  urgency: 1 | 2 | 3 | 4 | 5;
  createdAt: string;
  previousAssistance: boolean;
  requiredCapabilities: string[];
  status: 'draft' | 'waiting' | 'assigned' | 'resolved' | 'cancelled';
  verified: boolean;
  source: 'simulated' | 'manual' | 'local-parser' | 'ai-assisted' | 'ai-reviewed';
  reportedPeople?: number;
  locationLabel?: string;
  damage?: string[];
  verifiedAt?: string;
}

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  junction: number;
  capacity: number;
  capabilities: string[];
  available: boolean;
  simulated: boolean;
}

export interface AllocationRecommendation {
  incidentId: string;
  resourceId: string;
  score: number;
  distanceM: number | null;
  routeQuality: 'network' | 'unavailable' | 'not-applicable';
  explanation: string[];
}

export function waitingHoursForIncident(incident: Incident, now = Date.now(), simulationNow = Date.parse('2024-08-24T12:00:00.000Z')): number {
  const reference = incident.source === 'simulated' ? simulationNow : now;
  return Math.max(0, reference - Date.parse(incident.createdAt)) / 3600000;
}

export function recommendAllocations(incidents: Incident[], resources: Resource[], now = Date.now(), routeDistances?: Record<string, Float64Array>, simulationNow = Date.parse('2024-08-24T12:00:00.000Z')): AllocationRecommendation[] {
  const waiting = incidents.filter((incident) => incident.status === 'waiting' && incident.verified);
  const available = resources.filter((resource) => resource.available);
  const recommendations: AllocationRecommendation[] = [];
  const used = new Set<string>();
  const ranked = waiting.map((incident) => {
    const waitingHours = waitingHoursForIncident(incident, now, simulationNow);
    return { incident, waitingHours, priority: incident.urgency * 100 + waitingHours * 8 + (incident.previousAssistance ? 0 : 25) + Math.log10(Math.max(1, incident.population)) * 10 };
  }).sort((a, b) => b.priority - a.priority || a.incident.id.localeCompare(b.incident.id));
  for (const { incident, waitingHours, priority } of ranked) {
    const eligible = available.filter((candidate) => {
      if (used.has(candidate.id) || !incident.requiredCapabilities.every((capability) => candidate.capabilities.includes(capability))) return false;
      if (!routeDistances || candidate.type === 'boat') return true;
      const distance = routeDistances[candidate.id]?.[incident.junction ?? -1];
      return distance !== undefined && Number.isFinite(distance);
    });
    const rankedResources = eligible.map((candidate) => {
      const distance = routeDistances?.[candidate.id]?.[incident.junction ?? -1];
      const requiresRoad = candidate.type !== 'boat';
      const routeDistance = requiresRoad && distance !== undefined && Number.isFinite(distance) ? distance : null;
      const distancePenalty = routeDistance === null ? 0 : routeDistance / 500;
      const capacityScore = Math.min(50, candidate.capacity);
      const routeQuality: 'network' | 'unavailable' | 'not-applicable' = !requiresRoad ? 'not-applicable' : routeDistance === null ? 'unavailable' : 'network';
      return { candidate, routeDistance, routeQuality, selectionScore: priority + capacityScore - distancePenalty };
    }).sort((a, b) => {
      if (a.routeDistance !== null && b.routeDistance !== null && a.routeDistance !== b.routeDistance) return a.routeDistance - b.routeDistance;
      return b.selectionScore - a.selectionScore || a.candidate.id.localeCompare(b.candidate.id);
    });
    const selected = rankedResources[0];
    if (!selected) continue;
    const { candidate: resource, routeDistance, routeQuality } = selected;
    const requiresRoadRoute = resource.type !== 'boat';
    used.add(resource.id);
    const explanation = [
      `Verified urgency ${incident.urgency}/5`,
      `${waitingHours.toFixed(1)} hours waiting`,
      incident.previousAssistance ? 'Previous assistance recorded' : 'No previous assistance recorded',
      `Estimated affected population ${incident.population.toLocaleString('en-US')}`,
      `Compatible capabilities: ${resource.capabilities.join(', ')}`,
      ...(routeQuality === 'network' && routeDistance !== null ? [`Road distance to incident: ${(routeDistance / 1000).toFixed(1)} km`] : []),
      ...(routeQuality === 'unavailable' ? ['Reliable route distance is unavailable; distance is not used to invent a ranking'] : []),
      ...(!requiresRoadRoute ? ['Boat navigability is not inferred; human water-route verification is required'] : []),
      `Resource capacity: ${resource.capacity}`,
    ];
    recommendations.push({ incidentId: incident.id, resourceId: resource.id, score: Math.round(priority), distanceM: routeDistance, routeQuality, explanation });
  }
  return recommendations;
}

export type AllocationBlockCode = 'not-verified' | 'not-waiting' | 'no-network-location' | 'no-compatible-resources' | 'resources-unavailable' | 'no-reachable-route' | 'assigned-to-higher-priority';
export interface AllocationIssue { incidentId: string; code: AllocationBlockCode; resourceIds: string[] }

export function explainUnallocatedIncidents(
  incidents: Incident[], resources: Resource[], routeDistances: Record<string, Float64Array> | undefined,
  recommendations: AllocationRecommendation[],
): AllocationIssue[] {
  const recommended = new Set(recommendations.map((item) => item.incidentId));
  const used = new Set(recommendations.map((item) => item.resourceId));
  return incidents.filter((incident) => !recommended.has(incident.id)).flatMap((incident) => {
    const compatible = resources.filter((resource) => incident.requiredCapabilities.every((capability) => resource.capabilities.includes(capability)));
    let code: AllocationBlockCode;
    if (!incident.verified) code = 'not-verified';
    else if (incident.status !== 'waiting') code = 'not-waiting';
    else if (incident.junction === null) code = 'no-network-location';
    else if (!compatible.length) code = 'no-compatible-resources';
    else if (!compatible.some((resource) => resource.available)) code = 'resources-unavailable';
    else if (routeDistances && !compatible.some((resource) => resource.type === 'boat' || Number.isFinite(routeDistances[resource.id]?.[incident.junction ?? -1]))) code = 'no-reachable-route';
    else if (compatible.some((resource) => used.has(resource.id))) code = 'assigned-to-higher-priority';
    else code = 'resources-unavailable';
    return [{ incidentId: incident.id, code, resourceIds: compatible.map((resource) => resource.id) }];
  });
}

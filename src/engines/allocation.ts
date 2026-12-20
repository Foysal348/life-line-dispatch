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
  source: 'simulated' | 'manual' | 'ai-reviewed';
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

export function recommendAllocations(incidents: Incident[], resources: Resource[], now = Date.now(), routeDistances?: Record<string, Float64Array>): AllocationRecommendation[] {
  const waiting = incidents.filter((incident) => incident.status === 'waiting' && incident.verified);
  const available = resources.filter((resource) => resource.available);
  const recommendations: AllocationRecommendation[] = [];
  const used = new Set<string>();
  const ranked = waiting.map((incident) => {
    const waitingHours = Math.max(0, now - Date.parse(incident.createdAt)) / 3600000;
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
    }).sort((a, b) => b.selectionScore - a.selectionScore || a.candidate.id.localeCompare(b.candidate.id));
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

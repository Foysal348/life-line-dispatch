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
  explanation: string[];
}

export function recommendAllocations(incidents: Incident[], resources: Resource[], now = Date.now()): AllocationRecommendation[] {
  const waiting = incidents.filter((incident) => incident.status === 'waiting' && incident.verified);
  const available = resources.filter((resource) => resource.available);
  const recommendations: AllocationRecommendation[] = [];
  const used = new Set<string>();
  const ranked = waiting.map((incident) => {
    const waitingHours = Math.max(0, now - Date.parse(incident.createdAt)) / 3600000;
    return { incident, waitingHours, priority: incident.urgency * 100 + waitingHours * 8 + (incident.previousAssistance ? 0 : 25) + Math.log10(Math.max(1, incident.population)) * 10 };
  }).sort((a, b) => b.priority - a.priority || a.incident.id.localeCompare(b.incident.id));
  for (const { incident, waitingHours, priority } of ranked) {
    const resource = available.find((candidate) => !used.has(candidate.id) && incident.requiredCapabilities.every((capability) => candidate.capabilities.includes(capability)));
    if (!resource) continue;
    used.add(resource.id);
    const explanation = [
      `Verified urgency ${incident.urgency}/5`,
      `${waitingHours.toFixed(1)} hours waiting`,
      incident.previousAssistance ? 'Previous assistance recorded' : 'No previous assistance recorded',
      `Estimated affected population ${incident.population.toLocaleString('en-US')}`,
      `Compatible capabilities: ${resource.capabilities.join(', ')}`,
    ];
    recommendations.push({ incidentId: incident.id, resourceId: resource.id, score: Math.round(priority), explanation });
  }
  return recommendations;
}

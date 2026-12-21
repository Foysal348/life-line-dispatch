import { create } from 'zustand';
import type { AccessResult, GeoBoundaryCollection, HospitalStatus, NetworkData, Scenario } from '../data/types';
import { baselineScenario } from '../engines/accessibility';
import type { Incident, Resource } from '../engines/allocation';
import { createCampCandidates, createCommunityRecords, createSimulatedIncidents, createSimulatedResources, type CommunityRecord, type RiverObservation } from '../data/simulation';
import { loadNetwork } from '../data/network';
import { loadOperations, queueOperations } from '../data/persistence';
import { loadPreferences } from '../data/preferences';
import type { Language } from '../i18n/messages';
import type { Snapshot } from '../domain/snapshot';
import type { Activity, Assignment, AssignmentStatus } from '../domain/operations';
import { communitySectorId } from '../engines/communities';

export type View = 'overview' | 'communities' | 'dispatch' | 'infrastructure' | 'facilities' | 'scenarios' | 'reports' | 'quality';
export type { Activity, Assignment, AssignmentStatus } from '../domain/operations';

const initialScenario = baselineScenario({ id: 'feni-2024', name: 'Feni 2024 practice', floodFlag: 'dep_peak' });

interface AppState {
  network: NetworkData | null;
  boundaries: GeoBoundaryCollection | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
  scenario: Scenario;
  access: AccessResult | null;
  analysisBusy: boolean;
  analysisError: string | null;
  analysisRevision: number;
  view: View;
  selectedAreaId: string | null;
  selectedRoadId: number | null;
  selectedHospitalId: string | null;
  language: Language;
  theme: 'light' | 'dark';
  online: boolean;
  incidents: Incident[];
  resources: Resource[];
  assignments: Assignment[];
  activity: Activity[];
  communities: CommunityRecord[];
  camps: ReturnType<typeof createCampCandidates>;
  observations: RiverObservation[];
  past: Scenario[];
  future: Scenario[];
  savedScenarios: Scenario[];
  initialize: () => Promise<void>;
  setAccess: (access: AccessResult | null, busy?: boolean) => void;
  setAnalysisError: (message: string | null) => void;
  retryAnalysis: () => void;
  setView: (view: View) => void;
  setLanguage: (language: Language) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setOnline: (online: boolean) => void;
  selectArea: (id: string | null) => void;
  selectRoad: (id: number | null) => void;
  selectHospital: (id: string | null) => void;
  updateScenario: (change: Partial<Scenario>, action?: string) => void;
  toggleRoad: (roadId: number) => void;
  setHospitalStatus: (hospitalId: string, status: HospitalStatus) => void;
  undo: () => void;
  redo: () => void;
  resetScenario: () => void;
  resetOperations: () => void;
  saveScenario: () => void;
  addIncident: (incident: Incident) => void;
  verifyIncident: (id: string) => void;
  assignResource: (incidentId: string, resourceId: string) => void;
  transitionAssignment: (id: string, status: AssignmentStatus) => void;
  markContact: (areaId: string) => void;
  addObservation: (observation: RiverObservation) => void;
  importSnapshot: (snapshot: Snapshot) => void;
  clearNotice: () => void;
}

function activity(action: string, detail: string): Activity {
  return { id: crypto.randomUUID(), timestamp: new Date().toISOString(), action, detail };
}

export const useAppStore = create<AppState>((set, get) => ({
  network: null, boundaries: null, loading: true, error: null, notice: null,
  scenario: initialScenario, access: null, analysisBusy: true, analysisError: null, analysisRevision: 0, view: 'overview', selectedAreaId: null, selectedRoadId: null, selectedHospitalId: null,
  ...loadPreferences(), online: navigator.onLine,
  incidents: [], resources: [], assignments: [], activity: [], communities: [], camps: [], observations: [],
  past: [], future: [], savedScenarios: [],
  initialize: async () => {
    try {
      const [{ network, boundaries }, persisted] = await Promise.all([loadNetwork(), loadOperations()]);
      const simulatedIncidents = createSimulatedIncidents(network);
      const simulatedResources = createSimulatedResources(network);
      set({
        network, boundaries, loading: false,
        scenario: persisted?.scenario ?? initialScenario,
        incidents: persisted?.incidents ?? simulatedIncidents,
        resources: persisted?.resources ?? simulatedResources,
        assignments: (persisted?.assignments ?? []) as Assignment[],
        activity: (persisted?.activity ?? [activity('Simulation initialized', 'Historical Feni data and simulated operational overlays loaded')]) as Activity[],
        communities: persisted?.communities ?? createCommunityRecords(network), camps: createCampCandidates(network),
        observations: persisted?.observations ?? [], savedScenarios: persisted?.savedScenarios ?? [],
      });
    } catch (error) { set({ loading: false, error: error instanceof Error ? error.message : 'Initialization failed' }); }
  },
  setAccess: (access, busy = false) => set({ access, analysisBusy: busy, analysisError: null }),
  setAnalysisError: (analysisError) => set({ analysisError, analysisBusy: false }),
  retryAnalysis: () => set({ analysisRevision: get().analysisRevision + 1, analysisError: null, analysisBusy: true }),
  setView: (view) => set({ view }), setLanguage: (language) => set({ language }), setTheme: (theme) => set({ theme }),
  setOnline: (online) => set({ online }), selectArea: (selectedAreaId) => set({ selectedAreaId, selectedRoadId: null }), selectRoad: (selectedRoadId) => set({ selectedRoadId, selectedAreaId: null }),
  selectHospital: (selectedHospitalId) => set({ selectedHospitalId, view: 'facilities' }),
  updateScenario: (change, action = 'Scenario updated') => {
    const current = get().scenario;
    const next = { ...current, ...change };
    set({ scenario: next, past: [...get().past.slice(-49), current], future: [], activity: [activity(action, next.name), ...get().activity] });
  },
  toggleRoad: (roadId) => {
    const scenario = get().scenario;
    const closed = new Set(scenario.closedRoads);
    const reopened = new Set(scenario.reopenedRoads);
    const road = get().network?.roads[roadId];
    const modelClosed = road && scenario.floodFlag ? road.flags[scenario.floodFlag] : false;
    const effectivelyClosed = (closed.has(roadId) || Boolean(modelClosed)) && !reopened.has(roadId);
    if (effectivelyClosed) {
      closed.delete(roadId);
      if (modelClosed) reopened.add(roadId); else reopened.delete(roadId);
    } else { closed.add(roadId); reopened.delete(roadId); }
    get().updateScenario({ closedRoads: [...closed], reopenedRoads: [...reopened], mode: 'user-defined' }, effectivelyClosed ? 'Road reopened' : 'Road closed');
  },
  setHospitalStatus: (hospitalId, status) => {
    get().updateScenario({ hospitalStatuses: { ...get().scenario.hospitalStatuses, [hospitalId]: status }, mode: 'user-defined' }, 'Hospital status changed');
  },
  undo: () => {
    const past = get().past; if (!past.length) return;
    const previous = past[past.length - 1];
    set({ scenario: previous, past: past.slice(0, -1), future: [get().scenario, ...get().future], activity: [activity('Undo', previous.name), ...get().activity] });
  },
  redo: () => {
    const future = get().future; if (!future.length) return;
    const next = future[0];
    set({ scenario: next, past: [...get().past, get().scenario], future: future.slice(1), activity: [activity('Redo', next.name), ...get().activity] });
  },
  resetScenario: () => get().updateScenario({ ...initialScenario }, 'Scenario reset'),
  resetOperations: () => {
    const network = get().network; if (!network) return;
    set({
      scenario: initialScenario, incidents: createSimulatedIncidents(network), resources: createSimulatedResources(network),
      assignments: [], communities: createCommunityRecords(network), observations: [], savedScenarios: [], past: [], future: [],
      activity: [activity('Workspace reset', 'Returned to the original simulated practice state')], notice: 'workspaceReset',
    });
  },
  saveScenario: () => {
    const scenario = { ...get().scenario, id: crypto.randomUUID(), name: get().scenario.name };
    set({ savedScenarios: [...get().savedScenarios, scenario], notice: 'scenarioSaved' });
  },
  addIncident: (incident) => set({ incidents: [incident, ...get().incidents], activity: [activity('Incident created', incident.title), ...get().activity] }),
  verifyIncident: (id) => set({
    incidents: get().incidents.map((item) => item.id === id ? { ...item, verified: true, verifiedAt: new Date().toISOString(), status: 'waiting' } : item),
    activity: [activity('Incident verified', get().incidents.find((item) => item.id === id)?.title ?? 'Incident'), ...get().activity],
  }),
  assignResource: (incidentId, resourceId) => {
    const state = get();
    const incident = state.incidents.find((item) => item.id === incidentId);
    const resource = state.resources.find((item) => item.id === resourceId);
    const conflict = state.assignments.some((item) => item.resourceId === resourceId && ['assigned', 'departed', 'arrived'].includes(item.status));
    if (!incident || !resource || !resource.available || conflict || incident.status !== 'waiting' || !incident.verified) {
      set({ notice: 'assignmentUnavailable' }); return;
    }
    if (!incident.requiredCapabilities.every((capability) => resource.capabilities.includes(capability))) {
      set({ notice: 'capabilityMismatch' }); return;
    }
    const assignment: Assignment = { id: crypto.randomUUID(), incidentId, resourceId, status: 'assigned', assignedAt: new Date().toISOString() };
    set({
      assignments: [assignment, ...state.assignments],
      resources: state.resources.map((item) => item.id === resourceId ? { ...item, available: false } : item),
      incidents: state.incidents.map((item) => item.id === incidentId ? { ...item, status: 'assigned' } : item),
      activity: [activity('Resource assigned', `${resource.name} -> ${incident.title}`), ...state.activity], notice: null,
    });
  },
  transitionAssignment: (id, status) => {
    const state = get(); const current = state.assignments.find((item) => item.id === id);
    if (!current) return;
    const allowed: Record<AssignmentStatus, AssignmentStatus[]> = { assigned: ['departed', 'cancelled'], departed: ['arrived', 'cancelled'], arrived: ['resolved', 'cancelled'], resolved: [], cancelled: [] };
    if (!allowed[current.status].includes(status)) { set({ notice: 'invalidTransition' }); return; }
    const timestamp = new Date().toISOString();
    const assignments = state.assignments.map((item) => item.id === id ? { ...item, status, [`${status}At`]: timestamp } : item);
    const incident = state.incidents.find((item) => item.id === current.incidentId);
    const finished = status === 'resolved' || status === 'cancelled';
    set({
      assignments,
      resources: finished ? state.resources.map((item) => item.id === current.resourceId ? { ...item, available: true } : item) : state.resources,
      incidents: finished ? state.incidents.map((item) => item.id === current.incidentId ? { ...item, status: status === 'resolved' ? 'resolved' : 'waiting' } : item) : state.incidents,
      communities: status === 'resolved' && incident ? state.communities.map((item) => item.areaId === incident.areaId ? { ...item, assistanceReceived: true } : item) : state.communities,
      activity: [activity(`Assignment ${status}`, incident?.title ?? 'Incident'), ...state.activity], notice: null,
    });
  },
  markContact: (areaId) => {
    const area = get().network?.areas.find((item) => item.id === areaId);
    set({
      communities: get().communities.map((item) => item.areaId === areaId ? { ...item, lastContactHours: 0 } : item),
      activity: [activity('Community contact verified', area ? `${area.upazila} ${communitySectorId(areaId)}` : 'Community'), ...get().activity],
    });
  },
  addObservation: (observation) => set({ observations: [observation, ...get().observations], activity: [activity('Manual river observation added', observation.station), ...get().activity] }),
  importSnapshot: (snapshot) => set({
    scenario: snapshot.scenario, incidents: snapshot.incidents, resources: snapshot.resources,
    assignments: snapshot.assignments, activity: [activity('Snapshot imported', snapshot.exportedAt), ...snapshot.activity],
    communities: snapshot.communities ?? get().communities, observations: snapshot.observations ?? get().observations,
    savedScenarios: snapshot.savedScenarios ?? get().savedScenarios,
    past: [], future: [], notice: 'snapshotImported',
  }),
  clearNotice: () => set({ notice: null }),
}));

export async function persistCurrentState(): Promise<void> {
  const state = useAppStore.getState();
  if (!state.network) return;
  await queueOperations({
    scenario: state.scenario, incidents: state.incidents, resources: state.resources,
    assignments: state.assignments, activity: state.activity, communities: state.communities,
    observations: state.observations, savedScenarios: state.savedScenarios, updatedAt: new Date().toISOString(),
  });
}

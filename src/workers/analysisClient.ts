import type { AccessResult, Scenario } from '../data/types';
import type { InfrastructureAnalysis } from '../engines/infrastructure';
import type { CampCandidate, CampCoverage } from '../engines/coverage';
import type { AlternativeRoute } from '../engines/accessibility';
import type { Resource } from '../engines/allocation';

let worker: Worker | null = null;
let sequence = 0;
const latestByType = new Map<string, number>();
const pending = new Map<number, { type: string; resolve: (value: unknown) => void; reject: (error: Error) => void }>();

export class StaleAnalysisError extends Error {
  constructor() { super('A newer analysis request superseded this result'); this.name = 'StaleAnalysisError'; }
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const { requestId, type } = event.data;
      const request = pending.get(requestId);
      if (!request) return;
      pending.delete(requestId);
      if (latestByType.get(type) !== requestId) { request.reject(new StaleAnalysisError()); return; }
      if (event.data.error) request.reject(new Error(event.data.error));
      else request.resolve(event.data.result);
    };
    worker.onerror = (event) => {
      for (const request of pending.values()) request.reject(new Error(event.message));
      pending.clear(); worker?.terminate(); worker = null;
    };
  }
  return worker;
}

function request<T>(type: string, scenario: Scenario, candidates?: CampCandidate[], extra: Record<string, unknown> = {}): Promise<T> {
  const requestId = ++sequence;
  latestByType.set(type, requestId);
  return new Promise<T>((resolve, reject) => {
    pending.set(requestId, { type, resolve: resolve as (value: unknown) => void, reject });
    try { getWorker().postMessage({ requestId, type, scenario, candidates, ...extra }); }
    catch (error) { pending.delete(requestId); reject(error instanceof Error ? error : new Error('Worker request failed')); }
  });
}

export const analyzeAccess = (scenario: Scenario) => request<AccessResult>('access', scenario);
export const analyzeRepairs = (scenario: Scenario) => request<InfrastructureAnalysis>('repairs', scenario);
export const analyzeCamps = (scenario: Scenario, candidates: CampCandidate[]) => request<CampCoverage[]>('camps', scenario, candidates);
export const analyzeAlternative = (scenario: Scenario, areaId: string) => request<AlternativeRoute | null>('alternative', scenario, undefined, { areaId });
export const analyzeResourceRoutes = (scenario: Scenario, resources: Resource[]) => request<Record<string, Float64Array>>('resourceRoutes', scenario, undefined, { resources });

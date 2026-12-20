import type { AccessResult, Scenario } from '../data/types';
import type { RepairAnalysis } from '../engines/infrastructure';
import type { CampCandidate, CampCoverage } from '../engines/coverage';

let worker: Worker | null = null;
let sequence = 0;
const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const request = pending.get(event.data.requestId);
      if (!request) return;
      pending.delete(event.data.requestId);
      if (event.data.error) request.reject(new Error(event.data.error));
      else request.resolve(event.data.result);
    };
    worker.onerror = (event) => {
      for (const request of pending.values()) request.reject(new Error(event.message));
      pending.clear();
    };
  }
  return worker;
}

function request<T>(type: string, scenario: Scenario, candidates?: CampCandidate[]): Promise<T> {
  const requestId = ++sequence;
  return new Promise<T>((resolve, reject) => {
    pending.set(requestId, { resolve: resolve as (value: unknown) => void, reject });
    getWorker().postMessage({ requestId, type, scenario, candidates });
  });
}

export const analyzeAccess = (scenario: Scenario) => request<AccessResult>('access', scenario);
export const analyzeRepairs = (scenario: Scenario) => request<RepairAnalysis>('repairs', scenario);
export const analyzeCamps = (scenario: Scenario, candidates: CampCandidate[]) => request<CampCoverage[]>('camps', scenario, candidates);

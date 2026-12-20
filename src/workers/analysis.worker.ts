/// <reference lib="webworker" />
import { loadNetwork } from '../data/network';
import type { NetworkData, Scenario } from '../data/types';
import { computeAccessibility } from '../engines/accessibility';
import { analyzeRepairs } from '../engines/infrastructure';
import { analyzeCampCoverage, type CampCandidate } from '../engines/coverage';

let networkPromise: Promise<NetworkData> | null = null;
const worker = self as unknown as DedicatedWorkerGlobalScope;

worker.onmessage = async (event: MessageEvent) => {
  const { requestId, type, scenario } = event.data;
  try {
    networkPromise ??= loadNetwork().then((result) => result.network);
    const network = await networkPromise;
    if (type === 'access') {
      const result = computeAccessibility(network, scenario as Scenario);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'repairs') {
      const result = analyzeRepairs(network, scenario as Scenario, 8);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'camps') {
      const result = analyzeCampCoverage(network, scenario as Scenario, event.data.candidates as CampCandidate[]);
      worker.postMessage({ requestId, type, result });
    }
  } catch (error) {
    worker.postMessage({ requestId, error: error instanceof Error ? error.message : 'Analysis failed' });
  }
};

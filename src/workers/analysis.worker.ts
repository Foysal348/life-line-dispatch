/// <reference lib="webworker" />
import { loadNetwork } from '../data/network';
import type { NetworkData, Scenario } from '../data/types';
import { computeAccessibility, findAlternativeRoute } from '../engines/accessibility';
import { buildGraph, multiSourceDijkstra } from '../engines/graph';
import type { Resource } from '../engines/allocation';
import { analyzeInfrastructure } from '../engines/infrastructure';
import { analyzeCampCoverage, type CampCandidate } from '../engines/coverage';

let networkPromise: Promise<NetworkData> | null = null;
const worker = self as unknown as DedicatedWorkerGlobalScope;

function getNetwork(): Promise<NetworkData> {
  if (!networkPromise) {
    networkPromise = loadNetwork().then((result) => result.network).catch((error) => {
      networkPromise = null;
      throw error;
    });
  }
  return networkPromise;
}

worker.onmessage = async (event: MessageEvent) => {
  const { requestId, type, scenario } = event.data;
  try {
    const network = await getNetwork();
    if (type === 'access') {
      const result = computeAccessibility(network, scenario as Scenario);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'repairs') {
      const result = analyzeInfrastructure(network, scenario as Scenario);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'camps') {
      const result = analyzeCampCoverage(network, scenario as Scenario, event.data.candidates as CampCandidate[]);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'alternative') {
      const result = findAlternativeRoute(network, scenario as Scenario, event.data.areaId);
      worker.postMessage({ requestId, type, result });
    } else if (type === 'resourceRoutes') {
      const graph = buildGraph(network, scenario as Scenario);
      const result = Object.fromEntries((event.data.resources as Resource[]).map((resource) => [resource.id, multiSourceDijkstra(graph, [{ junction: resource.junction, hospitalIndex: 0 }], false).distances]));
      worker.postMessage({ requestId, type, result });
    }
  } catch (error) {
    worker.postMessage({ requestId, type, error: error instanceof Error ? error.message : 'Analysis failed' });
  }
};

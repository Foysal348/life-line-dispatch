import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { buildGraph, multiSourceDijkstra } from '../../src/engines/graph';
import { baselineScenario } from '../../src/engines/accessibility';
import { network, road } from './fixtures';

function naiveReference(nodeCount: number, edges: Array<[number, number, number]>): number[] {
  const distances = Array(nodeCount).fill(Number.POSITIVE_INFINITY);
  distances[0] = 0;
  for (let round = 0; round < nodeCount; round += 1) {
    for (const [from, to, weight] of edges) {
      if (distances[from] + weight < distances[to]) distances[to] = distances[from] + weight;
    }
  }
  return distances;
}

describe('graph differential checks', () => {
  it('matches a naive reverse shortest-path reference on generated directed graphs', () => {
    fc.assert(fc.property(fc.array(fc.tuple(fc.nat(7), fc.nat(7), fc.integer({ min: 1, max: 500 })), { minLength: 1, maxLength: 20 }), (rows) => {
      const roads = rows.map(([from, to, length], id) => road(id, from, to, length, { oneWay: 'forward' }));
      const data = network(roads, [['H0', 0]], []);
      data.junctions = Array.from({ length: 8 }, (_, id) => ({ id, lon: id, lat: 0 }));
      const result = multiSourceDijkstra(buildGraph(data, baselineScenario()), [{ junction: 0, hospitalIndex: 0 }], false);
      const expected = naiveReference(8, rows);
      for (let node = 0; node < 8; node += 1) expect(result.distances[node]).toBe(expected[node]);
    }), { numRuns: 40 });
  });
});

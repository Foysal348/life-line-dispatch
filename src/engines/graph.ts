import type { NetworkData, Road, Scenario, VehicleProfile } from '../data/types';

export interface GraphEdge { to: number; road: Road; weight: number }
export interface Graph { forward: GraphEdge[][]; reverse: GraphEdge[][] }

export function vehicleAllows(road: Road, vehicle: VehicleProfile): boolean {
  if (vehicle === 'foot') return road.kind !== 'construction';
  return road.motor;
}

export function effectiveClosedRoads(network: NetworkData, scenario: Scenario): Set<number> {
  const closed = new Set<number>();
  if (scenario.floodFlag) {
    for (const road of network.roads) if (road.flags[scenario.floodFlag]) closed.add(road.id);
  }
  for (const id of scenario.closedRoads) closed.add(id);
  for (const id of scenario.reopenedRoads) closed.delete(id);
  return closed;
}

export function buildGraph(network: NetworkData, scenario: Scenario): Graph {
  const forward: GraphEdge[][] = Array.from({ length: network.junctions.length }, () => []);
  const reverse: GraphEdge[][] = Array.from({ length: network.junctions.length }, () => []);
  const closed = effectiveClosedRoads(network, scenario);
  const limited = new Set(scenario.limitedRoads);
  for (const road of network.roads) {
    if (closed.has(road.id) || !vehicleAllows(road, scenario.vehicle)) continue;
    const weight = Math.max(road.lengthM, 0.1) * (limited.has(road.id) ? 2 : 1);
    const add = (from: number, to: number) => {
      const edge = { to, road, weight };
      forward[from].push(edge);
      reverse[to].push({ to: from, road, weight });
    };
    if (road.oneWay !== 'backward') add(road.from, road.to);
    if (road.oneWay !== 'forward') add(road.to, road.from);
  }
  return { forward, reverse };
}

class MinHeap {
  private nodes: number[] = [];
  private costs: number[] = [];
  get size() { return this.nodes.length; }
  push(node: number, cost: number) {
    let index = this.nodes.length;
    this.nodes.push(node); this.costs.push(cost);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.costs[parent] <= cost) break;
      this.nodes[index] = this.nodes[parent]; this.costs[index] = this.costs[parent]; index = parent;
    }
    this.nodes[index] = node; this.costs[index] = cost;
  }
  pop(): [number, number] | undefined {
    if (!this.nodes.length) return undefined;
    const node = this.nodes[0]; const cost = this.costs[0];
    const lastNode = this.nodes.pop()!; const lastCost = this.costs.pop()!;
    if (this.nodes.length) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1; const right = left + 1;
        if (left >= this.nodes.length) break;
        const child = right < this.nodes.length && this.costs[right] < this.costs[left] ? right : left;
        if (this.costs[child] >= lastCost) break;
        this.nodes[index] = this.nodes[child]; this.costs[index] = this.costs[child]; index = child;
      }
      this.nodes[index] = lastNode; this.costs[index] = lastCost;
    }
    return [node, cost];
  }
}

export interface PathResult {
  distances: Float64Array;
  nearestHospitals: Int32Array;
  previousNodes: Int32Array;
  previousRoads: Int32Array;
}

export function multiSourceDijkstra(
  graph: Graph,
  sources: Array<{ junction: number; hospitalIndex: number }>,
  reverse = true,
): PathResult {
  const count = graph.forward.length;
  const distances = new Float64Array(count); distances.fill(Number.POSITIVE_INFINITY);
  const nearestHospitals = new Int32Array(count); nearestHospitals.fill(-1);
  const previousNodes = new Int32Array(count); previousNodes.fill(-1);
  const previousRoads = new Int32Array(count); previousRoads.fill(-1);
  const heap = new MinHeap();
  for (const source of sources) {
    if (source.junction < 0 || source.junction >= count) continue;
    if (distances[source.junction] > 0) {
      distances[source.junction] = 0;
      nearestHospitals[source.junction] = source.hospitalIndex;
      heap.push(source.junction, 0);
    }
  }
  const adjacency = reverse ? graph.reverse : graph.forward;
  while (heap.size) {
    const entry = heap.pop()!;
    const [node, cost] = entry;
    if (cost !== distances[node]) continue;
    for (const edge of adjacency[node]) {
      const nextCost = cost + edge.weight;
      if (nextCost < distances[edge.to]) {
        distances[edge.to] = nextCost;
        nearestHospitals[edge.to] = nearestHospitals[node];
        previousNodes[edge.to] = node;
        previousRoads[edge.to] = edge.road.id;
        heap.push(edge.to, nextCost);
      }
    }
  }
  return { distances, nearestHospitals, previousNodes, previousRoads };
}

export function reachableNodes(result: PathResult): Set<number> {
  const reached = new Set<number>();
  for (let index = 0; index < result.distances.length; index += 1) {
    if (Number.isFinite(result.distances[index])) reached.add(index);
  }
  return reached;
}

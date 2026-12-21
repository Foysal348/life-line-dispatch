import { describe, expect, it } from 'vitest';
import { baselineScenario, computeAccessibility, findAlternativeRoute, pathForArea } from '../../src/engines/accessibility';
import { network, road } from './fixtures';

describe('directed healthcare accessibility', () => {
  it('respects a forward one-way road and finds the shortest weighted route', () => {
    const data = network([
      road(0, 0, 1, 100, { oneWay: 'forward' }), road(1, 1, 2, 100), road(2, 0, 2, 500),
    ], [['H0', 2]], [['A0', 100, 0]]);
    const result = computeAccessibility(data, baselineScenario());
    expect(result.areas[0].distanceM).toBe(200);
    expect(result.summary.reachablePopulation).toBe(100);
    expect(pathForArea(data, result, 'A0')?.roads).toEqual([0, 1]);
  });

  it('does not traverse a one-way road against its direction', () => {
    const data = network([road(0, 0, 1, 100, { oneWay: 'forward' })], [['H0', 0]], [['A0', 100, 1]]);
    const result = computeAccessibility(data, baselineScenario());
    expect(result.areas[0].reachable).toBe(false);
  });

  it('separates newly disconnected, previously disconnected, and no-road populations', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 3, 4),
    ], [['H0', 0]], [['A0', 100, 2], ['A1', 50, 4], ['A2', 10, null]]);
    const result = computeAccessibility(data, baselineScenario({ closedRoads: [0] }));
    expect(result.summary.newlyDisconnectedPopulation).toBe(100);
    expect(result.summary.previouslyDisconnectedPopulation).toBe(50);
    expect(result.summary.noRoadPopulation).toBe(10);
    expect(result.summary.uncertainPopulation).toBe(10);
  });

  it('recomputes to an alternative facility when a hospital is unavailable', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 2, 3),
    ], [['H0', 0], ['H1', 3]], [['A0', 100, 1]]);
    const open = computeAccessibility(data, baselineScenario());
    const closed = computeAccessibility(data, baselineScenario({ hospitalStatuses: { H0: 'unavailable' } }));
    expect(open.areas[0].hospitalId).toBe('H0');
    expect(closed.areas[0].hospitalId).toBe('H1');
    expect(closed.areas[0].distanceM).toBe(200);
    expect(closed.summary.reachablePopulation).toBe(open.summary.reachablePopulation);
  });

  it('marks access uncertain when an unknown hospital could provide the only route', () => {
    const data = network([road(0, 0, 1)], [['H0', 0]], [['A0', 100, 1]]);
    const result = computeAccessibility(data, baselineScenario({ hospitalStatuses: { H0: 'unknown' } }));
    expect(result.areas[0].status).toBe('unknown');
    expect(result.summary.uncertainPopulation).toBe(100);
    expect(result.summary.newlyDisconnectedPopulation).toBe(0);
  });

  it('finds an alternative route when the shortest road is removed', () => {
    const data = network([
      road(0, 0, 2, 100), road(1, 0, 1, 200), road(2, 1, 2, 200),
    ], [['H0', 0]], [['A0', 100, 2]]);
    const alternative = findAlternativeRoute(data, baselineScenario(), 'A0');
    expect(alternative?.distanceM).toBe(400);
    expect(alternative?.roadIds).toEqual([2, 1]);
  });

  it('keeps limited hospitals physically reachable and reports operational alternatives', () => {
    const data = network([
      road(0, 0, 1), road(1, 1, 2), road(2, 2, 3),
    ], [['H0', 0], ['H1', 3]], [['A0', 100, 1]]);
    const result = computeAccessibility(data, baselineScenario({ hospitalStatuses: { H0: 'limited' } }));
    expect(result.areas[0].reachable).toBe(true);
    expect(result.areas[0].hospitalId).toBe('H0');
    expect(result.areas[0].serviceConstraint).toBe('limited-services');
    expect(result.areas[0].physicalHospitalDistanceM).toBe(100);
    expect(result.areas[0].alternativeHospitalId).toBe('H1');
    expect(result.areas[0].alternativeDistanceM).toBe(200);
    expect(result.summary.serviceConstrainedPopulation).toBe(100);
  });

  it('handles all hospitals unavailable and empty sources', () => {
    const data = network([road(0, 0, 1)], [['H0', 0]], [['A0', 100, 1]]);
    const result = computeAccessibility(data, baselineScenario({ hospitalStatuses: { H0: 'unavailable' } }));
    expect(result.summary.reachablePopulation).toBe(0);
    expect(result.summary.newlyDisconnectedPopulation).toBe(100);
  });
});

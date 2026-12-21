import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseNetwork } from '../../src/data/network';
import { extractIncidentLocally } from '../../src/engines/incident-intake';

const network = parseNetwork(JSON.parse(readFileSync('public/data/feni.json', 'utf8')));

describe('deterministic local incident intake', () => {
  it('extracts location, bridge damage, reported people, and boat assistance', () => {
    const result = extractIncidentLocally(network, 'Bridge broken in Sonagazi, 50 people need boat rescue.');
    expect(result.locationCandidate).toBe('Sonagazi');
    expect(result.areaId).toBe(network.areas.find((area) => area.upazila === 'Sonagazi')?.id);
    expect(result.reportedPeople).toBe(50);
    expect(result.damage).toContain('bridge-damage');
    expect(result.requiredCapabilities).toEqual(['water-rescue']);
    expect(result.source).toBe('local-parser');
  });

  it('never substitutes a default area for an unknown location', () => {
    const result = extractIncidentLocally(network, 'A bridge is broken somewhere, 12 people need help.');
    expect(result.locationCandidate).toBeNull();
    expect(result.areaId).toBeNull();
    expect(result.missingFields).toContain('location-required');
  });
});

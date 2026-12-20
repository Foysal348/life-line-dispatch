import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeGeometry, decodePolygon, parseNetwork } from '../../src/data/network';

describe('network package decoding', () => {
  it('decodes delta roads and absolute closed population polygons differently', () => {
    expect(decodeGeometry([100000, 200000, 10, -10, 5, 5])).toEqual([[1, 2], [1.0001, 1.9999], [1.00015, 1.99995]]);
    expect(decodePolygon([100000, 200000, 100100, 200000, 100000, 200100])).toEqual([[1, 2], [1.001, 2], [1, 2.001], [1, 2]]);
  });

  it('parses every packaged road and keeps area polygons inside the district bbox', () => {
    const compact = JSON.parse(readFileSync('public/data/feni.json', 'utf8'));
    const data = parseNetwork(compact);
    expect(data.roads).toHaveLength(19004);
    expect(data.areas).toHaveLength(1116);
    for (const area of data.areas) {
      expect(area.polygon.length).toBeGreaterThanOrEqual(4);
      expect(area.polygon[0]).toEqual(area.polygon[area.polygon.length - 1]);
      for (const [lon, lat] of area.polygon) {
        expect(lon).toBeGreaterThanOrEqual(data.bbox[0] - 0.01);
        expect(lon).toBeLessThanOrEqual(data.bbox[2] + 0.01);
        expect(lat).toBeGreaterThanOrEqual(data.bbox[1] - 0.01);
        expect(lat).toBeLessThanOrEqual(data.bbox[3] + 0.01);
      }
    }
  });
});

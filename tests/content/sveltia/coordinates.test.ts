import assert from 'node:assert/strict';
import test from 'node:test';
import { CoordinatesTextSchema } from '../../../src/content/sveltia/coordinates.ts';

test('coordinates text reads the "lat, lng" copied from Google Maps', () => {
  assert.deepEqual(CoordinatesTextSchema.parse('28.96286, -13.55117'), { lat: 28.96286, lng: -13.55117 });
  assert.deepEqual(CoordinatesTextSchema.parse(' 28.96286,-13.55117 '), { lat: 28.96286, lng: -13.55117 });
  assert.deepEqual(CoordinatesTextSchema.parse('-90, 180'), { lat: -90, lng: 180 });
});

test('coordinates text rejects other formats', () => {
  for (const text of ['', '28.96286', '28,96286, -13,55117', '28.96286 -13.55117', 'lat, lng', '1e2, 0']) {
    assert.equal(CoordinatesTextSchema.safeParse(text).success, false, text);
  }
  assert.equal(CoordinatesTextSchema.safeParse(28.96).success, false);
});

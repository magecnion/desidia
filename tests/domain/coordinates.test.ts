import assert from 'node:assert/strict';
import test from 'node:test';
import { CoordinatesSchema } from '../../src/domain/coordinates.ts';

test('coordinates parse the "lat, lng" text copied from Google Maps', () => {
  assert.deepEqual(CoordinatesSchema.parse('28.96286, -13.55117'), { lat: 28.96286, lng: -13.55117 });
  assert.deepEqual(CoordinatesSchema.parse(' 28.96286,-13.55117 '), { lat: 28.96286, lng: -13.55117 });
  assert.deepEqual(CoordinatesSchema.parse('-90, 180'), { lat: -90, lng: 180 });
});

test('coordinates reject other formats and out-of-range values', () => {
  for (const text of ['', '28.96286', '28,96286, -13,55117', '28.96286 -13.55117', 'lat, lng', '91, 0', '0, -181', '1e2, 0']) {
    assert.equal(CoordinatesSchema.safeParse(text).success, false, text);
  }
  assert.equal(CoordinatesSchema.safeParse(28.96).success, false);
});

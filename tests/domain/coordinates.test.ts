import assert from 'node:assert/strict';
import test from 'node:test';
import { CoordinatesSchema } from '../../src/domain/coordinates.ts';

test('coordinates accept the whole range of latitudes and longitudes', () => {
  for (const coordinates of [{ lat: 28.96286, lng: -13.55117 }, { lat: -90, lng: 180 }, { lat: 90, lng: -180 }]) {
    assert.deepEqual(CoordinatesSchema.parse(coordinates), coordinates);
  }
});

test('coordinates reject out-of-range and non-numeric values', () => {
  for (const coordinates of [{ lat: 91, lng: 0 }, { lat: 0, lng: -181 }, { lat: '28', lng: 0 }, { lat: 28 }]) {
    assert.equal(CoordinatesSchema.safeParse(coordinates).success, false, JSON.stringify(coordinates));
  }
});

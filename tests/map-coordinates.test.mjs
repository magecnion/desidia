import assert from 'node:assert/strict';
import test from 'node:test';
import { isPosition, toLatLng, toPosition } from '../src/map/coordinates.ts';

const size = { width: 4000, height: 3000 };

test('positions map to CRS.Simple coordinates from the top-left corner', () => {
  assert.deepEqual(toLatLng({ x: 0, y: 0 }, size), [3000, 0]);
  assert.deepEqual(toLatLng({ x: 1, y: 1 }, size), [0, 4000]);
  assert.deepEqual(toLatLng({ x: 0.25, y: 0.75 }, size), [750, 1000]);
});

test('coordinates round-trip, survive a re-export at another resolution, and clamp to the illustration', () => {
  const position = { x: 0.1234, y: 0.5678 };
  assert.deepEqual(toPosition(toLatLng(position, size), size), position);
  const larger = { width: 8000, height: 6000 };
  assert.deepEqual(toPosition(toLatLng(position, larger), larger), position);
  assert.deepEqual(toPosition([-50, 4100], size), { x: 1, y: 1 });
  assert.deepEqual(toPosition([3100, -1], size), { x: 0, y: 0 });
});

test('isPosition accepts only numbers in 0..1', () => {
  assert.ok(isPosition({ x: 0, y: 1 }));
  for (const value of [null, undefined, {}, { x: 0.5 }, { x: '0.5', y: 0.5 }, { x: 1.01, y: 0 }, { x: 0, y: -0.01 }]) {
    assert.ok(!isPosition(value), JSON.stringify(value));
  }
});

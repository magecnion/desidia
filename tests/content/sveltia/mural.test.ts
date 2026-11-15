import assert from 'node:assert/strict';
import test from 'node:test';
import { MuralFromFileSchema } from '../../../src/content/sveltia/mural.ts';

const valid = {
  title: ' Mar de lava ',
  year: 2024,
  artists: ['ana'],
  location: { address: 'Calle Real 1', coordinates: '28.96286, -13.55117' },
};

test('a mural file reads into a mural, parsing the coordinates text', () => {
  assert.deepEqual(MuralFromFileSchema.parse(valid), {
    title: 'Mar de lava',
    year: 2024,
    artists: ['ana'],
    location: { address: 'Calle Real 1', coordinates: { lat: 28.96286, lng: -13.55117 } },
  });
});

test('a mural file rejects malformed data, unknown fields and broken domain invariants', () => {
  const invalid = [
    {},
    { ...valid, year: '2024' },
    { ...valid, location: { ...valid.location, coordinates: 'somewhere' } },
    { ...valid, location: { ...valid.location, zoom: 3 } },
    { ...valid, description: 'unknown field' },
    { ...valid, year: 1899 },
    { ...valid, location: { ...valid.location, coordinates: '91, 0' } },
  ];
  for (const file of invalid) {
    assert.equal(MuralFromFileSchema.safeParse(file).success, false, JSON.stringify(file));
  }
});

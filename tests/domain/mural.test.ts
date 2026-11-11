import assert from 'node:assert/strict';
import test from 'node:test';
import { compareMurals, MuralDataSchema, type Mural } from '../../src/domain/mural.ts';

const valid = {
  title: ' Mar de lava ',
  year: 2024,
  artists: ['ana'],
  location: { address: 'Calle Real 1', coordinates: '28.96286, -13.55117' },
};

test('mural data trims texts and parses the coordinates', () => {
  assert.deepEqual(MuralDataSchema.parse(valid), {
    title: 'Mar de lava',
    year: 2024,
    artists: ['ana'],
    location: { address: 'Calle Real 1', coordinates: { lat: 28.96286, lng: -13.55117 } },
  });
});

test('mural data rejects missing, invalid and unknown fields', () => {
  const invalid = [
    {},
    { ...valid, title: ' ' },
    { ...valid, year: 2024.5 },
    { ...valid, year: 1899 },
    { ...valid, year: '2024' },
    { ...valid, artists: [] },
    { ...valid, artists: ['ana', 'ana'] },
    { ...valid, location: { ...valid.location, address: '' } },
    { ...valid, location: { ...valid.location, coordinates: 'somewhere' } },
    { ...valid, location: { ...valid.location, zoom: 3 } },
    { ...valid, description: 'unknown field' },
  ];
  for (const data of invalid) {
    assert.equal(MuralDataSchema.safeParse(data).success, false, JSON.stringify(data));
  }
});

test('murals sort newest first, then by title', () => {
  const mural = (id: string, year: number, title: string): Mural =>
    ({ ...MuralDataSchema.parse({ ...valid, year, title }), id });
  const murals = [mural('a', 2023, 'Zoco'), mural('b', 2024, 'Ñu'), mural('c', 2024, 'Nube')];
  assert.deepEqual(murals.sort(compareMurals).map(({ id }) => id), ['c', 'b', 'a']);
});

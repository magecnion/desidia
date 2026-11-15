import assert from 'node:assert/strict';
import test from 'node:test';
import { compareMurals, MuralSchema, type Mural } from '../../src/domain/mural.ts';

const valid: Mural = {
  id: 'mar-de-lava',
  title: 'Mar de lava',
  year: 2024,
  artists: ['ana'],
  location: { address: 'Calle Real 1', coordinates: { lat: 28.96286, lng: -13.55117 } },
};

test('a mural trims its texts', () => {
  const untrimmed = { ...valid, title: ' Mar de lava ', location: { ...valid.location, address: ' Calle Real 1 ' } };
  assert.deepEqual(MuralSchema.parse(untrimmed), valid);
});

test('a mural rejects missing and invalid fields', () => {
  const invalid = [
    {},
    { ...valid, id: '' },
    { ...valid, title: ' ' },
    { ...valid, year: 2024.5 },
    { ...valid, year: 1899 },
    { ...valid, year: '2024' },
    { ...valid, artists: [] },
    { ...valid, artists: ['ana', 'ana'] },
    { ...valid, location: { ...valid.location, address: '' } },
    { ...valid, location: { ...valid.location, coordinates: { lat: 91, lng: 0 } } },
  ];
  for (const mural of invalid) {
    assert.equal(MuralSchema.safeParse(mural).success, false, JSON.stringify(mural));
  }
});

test('murals sort newest first, then by title', () => {
  const mural = (id: string, year: number, title: string): Mural => ({ ...valid, id, year, title });
  const murals = [mural('a', 2023, 'Zoco'), mural('b', 2024, 'Ñu'), mural('c', 2024, 'Nube')];
  assert.deepEqual(murals.sort(compareMurals).map(({ id }) => id), ['c', 'b', 'a']);
});

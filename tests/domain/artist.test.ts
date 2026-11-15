import assert from 'node:assert/strict';
import test from 'node:test';
import { ArtistSchema, compareArtistsByName, type Artist } from '../../src/domain/artist.ts';

test('an artist needs an id and a non-empty name, which is trimmed', () => {
  assert.deepEqual(ArtistSchema.parse({ id: 'ana', name: '  Ana Pérez ' }), { id: 'ana', name: 'Ana Pérez' });
  for (const artist of [null, {}, { id: 'ana', name: ' ' }, { id: 'ana', name: 123 }, { id: '', name: 'Ana' }]) {
    assert.equal(ArtistSchema.safeParse(artist).success, false, JSON.stringify(artist));
  }
});

test('artists sort by name following Spanish collation', () => {
  const artists: Artist[] = [
    { id: '3', name: 'Ñandú' },
    { id: '1', name: 'Óscar' },
    { id: '2', name: 'nadia' },
  ];
  assert.deepEqual(artists.sort(compareArtistsByName).map(artist => artist.name), ['nadia', 'Ñandú', 'Óscar']);
});

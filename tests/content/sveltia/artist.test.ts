import assert from 'node:assert/strict';
import test from 'node:test';
import { ArtistFromFileSchema } from '../../../src/content/sveltia/artist.ts';

test('an artist file reads into an artist', () => {
  assert.deepEqual(ArtistFromFileSchema.parse({ name: '  Ana Pérez ' }), { name: 'Ana Pérez' });
});

test('an artist file rejects malformed data, unknown fields and broken domain invariants', () => {
  for (const file of [null, {}, { name: 123 }, { name: 'Ana', bio: 'unknown field' }, { name: ' ' }]) {
    assert.equal(ArtistFromFileSchema.safeParse(file).success, false, JSON.stringify(file));
  }
});

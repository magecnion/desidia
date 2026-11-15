// The only content API pages and components use: it reads the collections and leaves the rules to the domain.
import { getCollection } from 'astro:content';
import { compareArtistsByName, type Artist } from '../domain/artist.ts';

/** All artists, sorted by name. */
export async function getArtists(): Promise<Artist[]> {
  return (await getCollection('artists'))
    .map(({ id, data }) => ({ id, ...data }))
    .toSorted(compareArtistsByName);
}

import { getCollection } from 'astro:content';
import type { Artist, MuralRef } from './artist/domain';
import { mediaKinds } from './media';
import type { Mural } from './mural/domain';

export type Catalog = { murals: Mural[]; artists: Artist[] };

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[catalog] ${message}`);
}

const byText = <T>(key: (item: T) => string) => (a: T, b: T) => key(a).localeCompare(key(b), 'es');

/**
 * Resolves mural → artist relations and derives, per artist, its murals and the mural media tagged with it.
 * Unknown artist IDs, and media tags for artists not credited on the mural, are skipped with a warning.
 */
export async function loadCatalog(): Promise<Catalog> {
  const [artistEntries, muralEntries] = await Promise.all([getCollection('artists'), getCollection('murals')]);
  const artists = new Map<string, Artist>(
    artistEntries.map(({ id, data }) => [
      id,
      {
        ...data,
        id,
        murals: [],
        images: data.images.map((url) => ({ url })),
        audios: data.audios.map((url) => ({ url })),
        videos: data.videos.map((url) => ({ url })),
      },
    ]),
  );

  const sortedMurals = [...muralEntries].sort(byText(({ data }) => data.title));
  const murals: Mural[] = sortedMurals.map(({ id, data }) => {
    const ref: MuralRef = { id, title: data.title, year: data.year };
    const credited = new Map<string, Artist>();
    for (const artistId of new Set(data.artists)) {
      const artist = artists.get(artistId);
      if (!artist) {
        warnOnce(`Mural ${id} references unknown artist ${artistId}; skipping it.`);
        continue;
      }
      credited.set(artistId, artist);
      artist.murals.push(ref);
    }

    for (const kind of mediaKinds) {
      for (const { url, featured_artists: tags } of data[kind]) {
        for (const artistId of new Set(tags)) {
          const artist = credited.get(artistId);
          if (!artist) {
            // Unknown credited artists were already reported above.
            if (!data.artists.includes(artistId)) {
              warnOnce(`Mural ${id} tags ${url} with artist ${artistId}, who is not credited on it; ignoring the tag.`);
            }
            continue;
          }
          if (!artist[kind].some((media) => media.url === url)) artist[kind].push({ url, mural: ref });
        }
      }
    }

    return {
      ...data,
      id,
      artists: [...credited.values()].map(({ id, name }) => ({ id, name })),
      images: data.images.map(({ url }) => ({ url })),
      audios: data.audios.map(({ url }) => ({ url })),
      videos: data.videos.map(({ url }) => ({ url })),
    };
  });

  return { murals, artists: [...artists.values()].sort(byText((artist) => artist.name)) };
}

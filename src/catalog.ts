import { getCollection, getEntry } from 'astro:content';
import type { Artist, MuralRef } from './artist/domain';
import type { Site } from './collective/domain';
import { latestEdition, listEditions, type Edition } from './edition/domain';
import { mediaKinds } from './media';
import type { Mural } from './mural/domain';
import { compareProjects, type Project } from './project/domain';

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
        // Artists have no LSE videos of their own; they get the ones tagged with them on their murals.
        lse_videos: [],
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
      lse_videos: data.lse_videos.map(({ url }) => ({ url })),
    };
  });

  return { murals, artists: [...artists.values()].sort(byText((artist) => artist.name)) };
}

/** The collective's texts and data, from `site.json` at the content root. */
export async function loadSite(): Promise<Site> {
  const entry = await getEntry('site', 'site');
  if (!entry) throw new Error('[catalog] Missing site.json in the content directory; it holds the collective texts.');
  return entry.data;
}

/** Projects in display order: by `order`, then newest year first. */
export async function loadProjects(): Promise<Project[]> {
  const entries = await getCollection('projects');
  return entries.map(({ id, data }) => ({ ...data, id })).sort(compareProjects);
}

export type Editions = { editions: Edition[]; latest: Edition | undefined };

/** Festival editions, newest first: edition entries plus a minimal edition per mural year without one. */
export async function loadEditions(): Promise<Editions> {
  const [entries, murals] = await Promise.all([getCollection('editions'), getCollection('murals')]);
  const editions = listEditions(entries, murals.map(({ data }) => data.year));
  return { editions, latest: latestEdition(editions) };
}

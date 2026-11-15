import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { resolveContentDirectory } from '../../build/content-directory.ts';
import { ArtistFromFileSchema } from './sveltia/artist.ts';

const contentDirectory = resolveContentDirectory();

/** Today the content is the JSON files Sveltia commits; another source means another loader here. */
export const collections = {
  artists: defineCollection({
    loader: glob({
      pattern: '*.json',
      base: pathToFileURL(join(contentDirectory, 'artists')),
      // The file name is the artist id, as the CMS creates it.
      generateId: ({ entry }) => entry.replace(/\.json$/, ''),
    }),
    schema: ArtistFromFileSchema,
  }),
};

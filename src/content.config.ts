import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveContentDirectory } from '../scripts/content-path.mjs';
import { artistSchema } from './artist/domain';
import { muralSchema } from './mural/domain';

const contentDirectory = await resolveContentDirectory();

// glob also removes cached entries when the directory no longer exists.
// IDs are the CMS slugs (UUIDs): filenames without the extension.
const jsonFolder = (name: string) =>
  glob({
    pattern: '*.json',
    base: pathToFileURL(join(contentDirectory, name)),
    generateId: ({ entry }) => entry.replace(/\.json$/, ''),
  });

const artists = defineCollection({ loader: jsonFolder('artists'), schema: artistSchema });
const murals = defineCollection({ loader: jsonFolder('murals'), schema: muralSchema });

export const collections = { artists, murals };

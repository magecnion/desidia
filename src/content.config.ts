import { defineCollection } from 'astro:content';
import type { Loader } from 'astro/loaders';
import { glob } from 'astro/loaders';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveContentDirectory } from '../scripts/content-path.mjs';
import { artistSchema } from './artist/domain';
import { siteSchema } from './collective/domain';
import { editionSchema, listEditions, type Edition } from './edition/domain';
import { muralSchema } from './mural/domain';
import { projectSchema } from './project/domain';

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

const projects = defineCollection({ loader: jsonFolder('projects'), schema: projectSchema });
// Years must be unique across files, which a per-entry schema cannot check: the loader does after loading.
const editionsLoader: Loader = {
  name: 'editions',
  async load(context) {
    await jsonFolder('editions').load(context);
    listEditions(context.store.values().map(({ id, data }) => ({ id, data: data as Edition })), []);
  },
};
const editions = defineCollection({ loader: editionsLoader, schema: editionSchema });
// A single file at the content root, read through glob so a missing file clears the cache too.
const site = defineCollection({
  loader: glob({ pattern: 'site.json', base: pathToFileURL(contentDirectory), generateId: () => 'site' }),
  schema: siteSchema,
});

export const collections = { artists, murals, projects, editions, site };

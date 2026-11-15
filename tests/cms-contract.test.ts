import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import { z } from 'zod';
import { ArtistFileSchema } from '../src/content/sveltia/artist.ts';
import { MuralFileSchema } from '../src/content/sveltia/mural.ts';

interface CmsField {
  name: string;
  required?: boolean;
  fields?: CmsField[];
}

interface CmsCollection {
  name: string;
  folder: string;
  fields: CmsField[];
}

const config = parse(await readFile(join(import.meta.dirname, '../public/admin/config.yml'), 'utf8'));
const collections = new Map<string, CmsCollection>(
  config.collections.map((collection: CmsCollection) => [collection.name, collection]),
);

/** The file format schema of each CMS collection. */
const schemas = { artists: ArtistFileSchema, murals: MuralFileSchema };

/** Field names as `parent.child` paths, marking optional ones with `?`. */
function cmsFields(fields: CmsField[], prefix = ''): string[] {
  return fields.flatMap(field => {
    const path = `${prefix}${field.name}${field.required === false ? '?' : ''}`;
    return field.fields ? [path, ...cmsFields(field.fields, `${prefix}${field.name}.`)] : [path];
  });
}

function formatFields(schema: z.ZodObject, prefix = ''): string[] {
  return Object.entries(schema.shape).flatMap(([name, field]) => {
    const path = `${prefix}${name}${field.safeParse(undefined).success ? '?' : ''}`;
    return field instanceof z.ZodObject ? [path, ...formatFields(field, `${prefix}${name}.`)] : [path];
  });
}

test('every CMS collection matches a file format schema field by field', () => {
  assert.deepEqual([...collections.keys()].sort(), Object.keys(schemas).sort());
  for (const [name, schema] of Object.entries(schemas)) {
    const collection = collections.get(name)!;
    assert.equal(collection.folder, `content/${name}`);
    assert.deepEqual(cmsFields(collection.fields).sort(), formatFields(schema).sort(), name);
  }
});

test('the CMS coordinates pattern accepts what the file format reads', () => {
  const location = collections.get('murals')!.fields.find(field => field.name === 'location')!;
  const coordinates = location.fields!.find(field => field.name === 'coordinates') as CmsField & { pattern: [string, string] };
  const pattern = new RegExp(coordinates.pattern[0]);
  for (const text of ['28.96286, -13.55117', ' 28.96286,-13.55117 ', '-90, 180']) {
    assert.match(text, pattern);
  }
  for (const text of ['28,96286, -13,55117', '28.96286 -13.55117', 'lat, lng']) {
    assert.doesNotMatch(text, pattern);
  }
});

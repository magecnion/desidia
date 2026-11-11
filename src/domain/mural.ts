import { z } from 'zod';
import { CoordinatesSchema } from './coordinates.ts';

/**
 * What a mural file contains, as written by the CMS (`content/murals/<id>.json`).
 * Strict, like the artist schema: unknown fields mean the CMS config and the domain have drifted apart.
 */
export const MuralDataSchema = z.strictObject({
  title: z.string().trim().min(1, 'Mural title must not be empty'),
  year: z.number().int().min(1900, 'Mural year must be 1900 or later'),
  /** Ids of the artists who painted it. */
  artists: z.array(z.string().min(1)).min(1, 'A mural needs at least one artist')
    .refine(ids => new Set(ids).size === ids.length, 'A mural must not list the same artist twice'),
  location: z.strictObject({
    address: z.string().trim().min(1, 'Mural address must not be empty'),
    coordinates: CoordinatesSchema,
  }),
});

export type MuralData = z.infer<typeof MuralDataSchema>;

/** A mural, identified by the name of its file. */
export interface Mural extends MuralData {
  id: string;
}

/** Newest first; murals from the same year by title. */
export function compareMurals(a: Mural, b: Mural): number {
  return b.year - a.year || a.title.localeCompare(b.title, 'es');
}

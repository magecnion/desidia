import { z } from 'zod';
import { CoordinatesSchema } from './coordinates.ts';

export const MuralSchema = z.object({
  id: z.string().min(1, 'Mural id must not be empty'),
  title: z.string().trim().min(1, 'Mural title must not be empty'),
  year: z.number().int().min(1900, 'Mural year must be 1900 or later'),
  /** Ids of the artists who painted it. */
  artists: z.array(z.string().min(1)).min(1, 'A mural needs at least one artist')
    .refine(ids => new Set(ids).size === ids.length, 'A mural must not list the same artist twice'),
  location: z.object({
    address: z.string().trim().min(1, 'Mural address must not be empty'),
    coordinates: CoordinatesSchema,
  }),
});

export type Mural = z.infer<typeof MuralSchema>;

/** Newest first; murals from the same year by title. */
export function compareMurals(a: Mural, b: Mural): number {
  return b.year - a.year || a.title.localeCompare(b.title, 'es');
}

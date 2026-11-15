import { z } from 'zod';

export const ArtistSchema = z.object({
  id: z.string().min(1, 'Artist id must not be empty'),
  name: z.string().trim().min(1, 'Artist name must not be empty'),
});

export type Artist = z.infer<typeof ArtistSchema>;

export function compareArtistsByName(a: Artist, b: Artist): number {
  return a.name.localeCompare(b.name, 'es');
}

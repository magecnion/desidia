import { z } from 'zod';
import { ArtistSchema } from '../../domain/artist.ts';

/**
 * An artist file as Sveltia writes it (`content/artists/<id>.json`).
 * Strict: a field the format doesn't know means the CMS config and this schema have drifted apart.
 */
export const ArtistFileSchema = z.strictObject({
  name: z.string(),
});

/** Reads an artist file into the artist it describes, except the id, which is the file name. */
export const ArtistFromFileSchema = ArtistFileSchema.pipe(ArtistSchema.omit({ id: true }));

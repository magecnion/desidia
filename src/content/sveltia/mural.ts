import { z } from 'zod';
import { MuralSchema } from '../../domain/mural.ts';
import { CoordinatesTextSchema } from './coordinates.ts';

/**
 * A mural file as Sveltia writes it (`content/murals/<id>.json`).
 * Strict, like the artist file: unknown fields mean the CMS config and this schema have drifted apart.
 */
export const MuralFileSchema = z.strictObject({
  title: z.string(),
  year: z.number(),
  artists: z.array(z.string()),
  location: z.strictObject({
    address: z.string(),
    coordinates: CoordinatesTextSchema,
  }),
});

/** Reads a mural file into the mural it describes, except the id, which is the file name. */
export const MuralFromFileSchema = MuralFileSchema.pipe(MuralSchema.omit({ id: true }));

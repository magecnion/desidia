import { z } from 'zod';
import { webUrl } from './content-schema.ts';

export const mediaKinds = ['images', 'audios', 'videos', 'lse_videos'] as const;
export type MediaKind = (typeof mediaKinds)[number];

/** Media owned by an artist: plain R2 URLs. */
export const urlList = z
  .array(webUrl)
  .nullish()
  .transform((value) => value ?? []);

/** Mural media: each item is tagged with the mural artists it relates to. */
export const taggedMediaList = z
  .array(
    z.object({
      url: webUrl,
      featured_artists: z.array(z.string()).min(1, 'Mural media must feature at least one artist'),
    }),
  )
  .nullish()
  .transform((value) => value ?? []);

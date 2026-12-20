import { z } from 'zod';
import { optionalText, requiredText, webUrl } from '../content-schema.ts';
import { urlList, type MediaKind } from '../media.ts';

const linkSchema = z.object({
  platform: requiredText('Artist link must have a platform'),
  url: webUrl,
});

// Sveltia single_file i18n: untranslated fields live only under the default locale.
export const artistSchema = z
  .object({
    es: z.object({
      name: requiredText('Artist must have a non-empty name'),
      bio: optionalText,
      images: urlList,
      audios: urlList,
      videos: urlList,
      links: z
        .array(linkSchema)
        .nullish()
        .transform((value) => value ?? []),
    }),
    en: z.object({ bio: optionalText }).nullish(),
  })
  .transform(({ es, en }) => ({ ...es, bio: { es: es.bio, en: en?.bio } }));

export type ArtistData = z.output<typeof artistSchema>;
export type MuralRef = { id: string; title: string; year: number };
/** An artist's own media item, or one from a mural it is tagged in. */
export type ArtistMedia = { url: string; mural?: MuralRef };
export type Artist = Omit<ArtistData, MediaKind> &
  Record<MediaKind, ArtistMedia[]> & { id: string; murals: MuralRef[] };

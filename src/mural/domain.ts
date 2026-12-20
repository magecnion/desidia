import { z } from 'zod';
import { optionalText, requiredText } from '../content-schema.ts';
import { taggedMediaList, type MediaKind } from '../media.ts';

// Sveltia single_file i18n: untranslated fields live only under the default locale.
export const muralSchema = z
  .object({
    es: z.object({
      title: requiredText('Mural must have a non-empty title'),
      year: z.number().int(),
      location: z.object({
        address: requiredText('Mural must have an address'),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      }),
      position: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }),
      description: optionalText,
      artists: z.array(z.string()).min(1, 'Mural must have at least one artist'),
      images: taggedMediaList,
      audios: taggedMediaList,
      videos: taggedMediaList,
      lse_videos: taggedMediaList,
    }),
    en: z.object({ description: optionalText }).nullish(),
  })
  .transform(({ es, en }) => ({
    ...es,
    description: { es: es.description, en: en?.description },
  }));

export type MuralData = z.output<typeof muralSchema>;
export type ArtistRef = { id: string; name: string };
export type Mural = Omit<MuralData, 'artists' | MediaKind> &
  Record<MediaKind, { url: string }[]> & { id: string; artists: ArtistRef[] };

/** Two-digit display number for the mural at `index` in the catalog order: 0 → "01". */
export function muralNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function mapUrl({ lat, lng }: MuralData['location']): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

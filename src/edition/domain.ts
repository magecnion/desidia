import { z } from 'zod';
import { list, optionalText, optionalUrl, requiredText, requiredUrl } from '../content-schema.ts';

// Sveltia single_file i18n: untranslated fields live only under the default locale. Translated list
// items (roles, activities) are stored as a full copy of the list under each locale and matched by index.
const activitySchema = z.object({
  date: z.iso.date('Activity date must be YYYY-MM-DD'),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Activity time must be HH:MM')
    .or(z.literal(''))
    .nullish()
    .transform((value) => value || undefined),
  title: requiredText('Activity must have a title'),
  place: optionalText,
  description: optionalText,
});

export const editionSchema = z
  .object({
    es: z.object({
      year: z.number().int(),
      identity: z
        .object({ images: list(requiredUrl('Identity image must be a URL')), text: optionalText })
        .nullish(),
      team: list(
        z.object({ name: requiredText('Team member must have a name'), role: requiredText('Team member must have a role') }),
      ),
      program: list(activitySchema),
      program_pdf: optionalUrl,
      sponsors: list(
        z.object({
          name: requiredText('Sponsor must have a name'),
          logo: requiredUrl('Sponsor must have a logo'),
          url: optionalUrl,
        }),
      ),
    }),
    en: z
      .object({
        identity: z.object({ text: optionalText }).nullish(),
        team: list(z.object({ role: optionalText })),
        program: list(z.object({ title: optionalText, description: optionalText })),
      })
      .nullish(),
  })
  .transform(({ es, en }) => ({
    year: es.year,
    identity: { images: es.identity?.images ?? [], text: { es: es.identity?.text, en: en?.identity?.text } },
    team: es.team.map((member, index) => ({ ...member, role: { es: member.role, en: en?.team[index]?.role } })),
    program: es.program.map((activity, index) => ({
      ...activity,
      title: { es: activity.title, en: en?.program[index]?.title },
      description: { es: activity.description, en: en?.program[index]?.description },
    })),
    program_pdf: es.program_pdf,
    sponsors: es.sponsors,
  }));

export type Edition = z.output<typeof editionSchema>;

/** An edition with nothing but its year: its page shows only its murals and artists. */
export function minimalEdition(year: number): Edition {
  return { year, identity: { images: [], text: { es: undefined, en: undefined } }, team: [], program: [], program_pdf: undefined, sponsors: [] };
}

/**
 * Every edition, newest first: one per edition entry plus a minimal one per mural year without an entry.
 * Throws when two entries share a year.
 */
export function listEditions(entries: { id: string; data: Edition }[], muralYears: number[]): Edition[] {
  const byYear = new Map<number, { id: string; data: Edition }>();
  for (const entry of entries) {
    const existing = byYear.get(entry.data.year);
    if (existing) {
      throw new Error(`Editions ${existing.id} and ${entry.id} share the year ${entry.data.year}; each year needs a single edition.`);
    }
    byYear.set(entry.data.year, entry);
  }
  const years = new Set([...byYear.keys(), ...muralYears]);
  return [...years].sort((a, b) => b - a).map((year) => byYear.get(year)?.data ?? minimalEdition(year));
}

/** The edition with the highest year, shown at /festival/. */
export function latestEdition(editions: Edition[]): Edition | undefined {
  return editions.reduce<Edition | undefined>((latest, edition) => (!latest || edition.year > latest.year ? edition : latest), undefined);
}

export type Activity = Edition['program'][number];

/** Program activities by date and then time; an activity without a time comes first on its day. */
export function programByDate(program: Activity[]): Activity[] {
  const key = ({ date, time }: Activity) => `${date} ${time ?? ''}`;
  return [...program].sort((a, b) => key(a).localeCompare(key(b)));
}

/** Path segments after the locale: every edition, the latest too, lives at /festival/[year]/. */
export function editionSegments(edition: Edition): string[] {
  return ['festival', String(edition.year)];
}

/**
 * The image on an edition's card: its first identity image or, without one, the first image of a mural
 * of its year (in catalog order). Undefined when neither exists.
 */
export function editionCover(edition: Edition, murals: { year: number; images: { url: string }[] }[]): string | undefined {
  return edition.identity.images[0] ?? murals.find((mural) => mural.year === edition.year && mural.images.length > 0)?.images[0].url;
}

/**
 * What an edition shows of the catalog: the murals of its year and the artists with a mural that year.
 * The map is the exception and shows every mural.
 */
export function editionCatalog<M extends { year: number }, A extends { murals: { year: number }[] }>(
  catalog: { murals: M[]; artists: A[] },
  year: number,
): { murals: M[]; artists: A[] } {
  return {
    murals: catalog.murals.filter((mural) => mural.year === year),
    artists: catalog.artists.filter((artist) => artist.murals.some((mural) => mural.year === year)),
  };
}

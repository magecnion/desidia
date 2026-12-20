import { z } from 'zod';
import { optionalText, requiredText, webUrl } from '../content-schema.ts';

const noImages = 'Project must have at least one image';

// Sveltia single_file i18n: untranslated fields live only under the default locale.
export const projectSchema = z
  .object({
    es: z.object({
      title: requiredText('Project must have a non-empty title'),
      year: z.number().int(),
      place: requiredText('Project must have a place'),
      credits: optionalText,
      images: z.array(webUrl, { error: noImages }).min(1, noImages),
      description: requiredText('Project must have a description'),
      order: z.number().int().nullish(),
    }),
    en: z.object({ title: optionalText, credits: optionalText, description: optionalText }).nullish(),
  })
  .transform(({ es, en }) => ({
    ...es,
    order: es.order ?? undefined,
    title: { es: es.title, en: en?.title },
    credits: { es: es.credits, en: en?.credits },
    description: { es: es.description, en: en?.description },
  }));

export type ProjectData = z.output<typeof projectSchema>;
export type Project = ProjectData & { id: string };

/** By `order` (unset last), then newest year first. */
export function compareProjects(a: Pick<ProjectData, 'order' | 'year'>, b: Pick<ProjectData, 'order' | 'year'>): number {
  return (a.order ?? Infinity) - (b.order ?? Infinity) || b.year - a.year;
}

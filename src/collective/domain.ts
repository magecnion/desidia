import { z } from 'zod';
import { list, optionalText, optionalUrl, requiredText, requiredUrl, webUrl } from '../content-schema.ts';
import type { Localized } from '../i18n.ts';

// Sveltia single_file i18n: untranslated fields live only under the default locale. Translated list
// items (team roles) are stored as a full copy of the list under each locale and matched by index.
const memberSchema = z.object({
  name: requiredText('Team member must have a name'),
  role: requiredText('Team member must have a role'),
  photo: requiredUrl('Team member must have a photo'),
});

const socialSchema = z.object({
  platform: requiredText('Social network must have a platform'),
  url: webUrl,
});

const callSchema = z.object({
  title: requiredText('The open call must have a title'),
  image: optionalUrl,
  text: optionalText,
  url: optionalUrl,
  file: optionalUrl,
  active: z.boolean().nullish().transform((value) => value ?? false),
});

const translatable = {
  bio_short: optionalText,
  bio_long: optionalText,
  festival_description: optionalText,
  projects_description: optionalText,
  objectives: optionalText,
};

export const siteSchema = z
  .object({
    es: z.object({
      ...translatable,
      festival_image: optionalUrl,
      team: list(memberSchema),
      socials: list(socialSchema),
      call: callSchema.nullish(),
      association: z.object({
        name: requiredText('The association must have a name'),
        cif: requiredText('The association must have a CIF'),
      }),
      email: z.email('The contact email must be a valid address'),
    }),
    en: z
      .object({
        ...translatable,
        team: list(z.object({ role: optionalText })),
        call: z.object({ title: optionalText, text: optionalText }).nullish(),
      })
      .nullish(),
  })
  .transform(({ es, en }) => {
    const pair = (key: keyof typeof translatable): Localized => ({ es: es[key], en: en?.[key] });
    return {
      bio_short: pair('bio_short'),
      bio_long: pair('bio_long'),
      festival_description: pair('festival_description'),
      projects_description: pair('projects_description'),
      objectives: pair('objectives'),
      festival_image: es.festival_image,
      team: es.team.map((member, index) => ({
        ...member,
        role: { es: member.role, en: en?.team[index]?.role },
      })),
      socials: es.socials,
      call: es.call && {
        ...es.call,
        title: { es: es.call.title, en: en?.call?.title },
        text: { es: es.call.text, en: en?.call?.text },
      },
      association: es.association,
      email: es.email,
    };
  });

export type Site = z.output<typeof siteSchema>;
export type Call = NonNullable<Site['call']>;
export type CallLink = { kind: 'file' | 'url'; href: string };

/**
 * Where the open call points: the uploaded PDF wins over the external URL.
 * Undefined when the call is inactive or has neither, so it gets no slide.
 */
export function callLink(call: Call | undefined): CallLink | undefined {
  if (!call?.active) return undefined;
  if (call.file) return { kind: 'file', href: call.file };
  if (call.url) return { kind: 'url', href: call.url };
  return undefined;
}

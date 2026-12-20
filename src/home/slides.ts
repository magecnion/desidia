import { callLink, type CallLink, type Site } from '../collective/domain.ts';
import type { Localized } from '../i18n.ts';
import type { Project } from '../project/domain.ts';

export type Slide =
  | { kind: 'festival'; text: Localized; image?: string }
  | { kind: 'call'; title: Localized; text: Localized; image?: string; link: CallLink }
  | { kind: 'project'; id: string; title: Localized; image: string };

/**
 * The Home's featured slides: the festival, then the open call (only when it is active and has a PDF or
 * a link), then the projects in their display order, each with its first image.
 */
export function homeSlides(site: Pick<Site, 'festival_description' | 'festival_image' | 'call'>, projects: Project[]): Slide[] {
  const slides: Slide[] = [{ kind: 'festival', text: site.festival_description, image: site.festival_image }];
  const link = callLink(site.call ?? undefined);
  if (site.call && link) slides.push({ kind: 'call', title: site.call.title, text: site.call.text, image: site.call.image, link });
  for (const project of projects) slides.push({ kind: 'project', id: project.id, title: project.title, image: project.images[0] });
  return slides;
}

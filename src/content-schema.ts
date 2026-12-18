import { z } from 'zod';

export const requiredText = (message: string) =>
  z.string().refine((value) => value.trim().length > 0, message);

/** Optional CMS text: empty values (null, blank) become undefined so locale fallback applies. */
export const optionalText = z
  .string()
  .nullish()
  .transform((value) => (value?.trim() ? value : undefined));

/** http(s) only, so stored values cannot inject `javascript:` links. */
export const webUrl = z.url({ protocol: /^https?$/ });

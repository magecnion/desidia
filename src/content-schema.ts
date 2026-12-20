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

/** Required http(s) URL, such as an uploaded file; `message` also covers a missing or empty value. */
export const requiredUrl = (message: string) => z.url({ protocol: /^https?$/, error: message });

/** Optional http(s) URL: the CMS stores an emptied field as "" or null, which become undefined. */
export const optionalUrl = z
  .union([z.literal(''), webUrl])
  .nullish()
  .transform((value) => value || undefined);

/** Optional CMS list: a missing or null list becomes empty. */
export const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value): z.output<T>[] => value ?? []);

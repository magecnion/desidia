import { z } from 'zod';

const NUMBER = String.raw`-?\d+(?:\.\d+)?`;
const COORDINATES_TEXT = new RegExp(String.raw`^\s*(${NUMBER})\s*,\s*(${NUMBER})\s*$`);

/**
 * Coordinates as the client pastes them from Google Maps: `"lat, lng"`, e.g. `"28.96286, -13.55117"`.
 * Only reads the text; the domain checks the range.
 */
export const CoordinatesTextSchema = z.string().transform((text, context) => {
  const match = COORDINATES_TEXT.exec(text);
  if (!match) {
    context.addIssue({ code: 'custom', message: `Expected coordinates as "lat, lng", got "${text}"` });
    return z.NEVER;
  }
  return { lat: Number(match[1]), lng: Number(match[2]) };
});

import { z } from 'zod';

/** A point on Earth, in decimal degrees. */
export interface Coordinates {
  lat: number;
  lng: number;
}

const NUMBER = String.raw`-?\d+(?:\.\d+)?`;
const COORDINATES_TEXT = new RegExp(String.raw`^\s*(${NUMBER})\s*,\s*(${NUMBER})\s*$`);

/**
 * Coordinates as the client copies them from Google Maps: `"lat, lng"`, e.g. `"28.96286, -13.55117"`.
 */
export const CoordinatesSchema = z.string().transform((text, context): Coordinates => {
  const match = COORDINATES_TEXT.exec(text);
  const lat = Number(match?.[1]);
  const lng = Number(match?.[2]);
  if (!match || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    context.addIssue({ code: 'custom', message: `Expected coordinates as "lat, lng", got "${text}"` });
    return z.NEVER;
  }
  return { lat, lng };
});

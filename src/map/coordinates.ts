import type { Illustration } from "./illustration";

/** Normalized 0..1 from the illustration's top-left corner; x grows right, y grows down. */
export type Position = { x: number; y: number };
type Size = Pick<Illustration, "width" | "height">;

/** `CRS.Simple` bounds `[[0, 0], [height, width]]`: Leaflet's y grows up. */
export const toLatLng = (
  { x, y }: Position,
  { width, height }: Size,
): [number, number] => [height * (1 - y), width * x];

// 4 decimals: under a pixel up to 10k px per side.
const normalize = (value: number) =>
  Math.round(Math.min(1, Math.max(0, value)) * 1e4) / 1e4;

/** Clamped to the illustration. */
export const toPosition = (
  [lat, lng]: [number, number],
  { width, height }: Size,
): Position => ({
  x: normalize(lng / width),
  y: normalize(1 - lat / height),
});

export const isPosition = (value: unknown): value is Position =>
  typeof value === "object" &&
  value !== null &&
  [(value as Position).x, (value as Position).y].every(
    (n) => typeof n === "number" && n >= 0 && n <= 1,
  );

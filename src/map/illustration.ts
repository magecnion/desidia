export type Illustration = { url: string; width: number; height: number };

/**
 * The map murals are placed on (in the CMS) and shown on (the festival map): the drawing of Arrecife,
 * managed by the developer. `width`/`height` are its intrinsic size (the SVG viewBox, or the image's pixels).
 * To replace it, add a new versioned file and update this constant. Mural positions survive a re-export with
 * the same composition and aspect ratio; a different drawing means re-placing every mural in the CMS.
 */
export const illustration: Illustration = {
  url: "/media/arrecife-map-v2.svg",
  width: 2828,
  height: 1388,
};

/** The whole island, shown alone (without murals) in the Home's festival section. */
export const islandIllustration: Illustration = {
  url: "/media/lanzarote-map-v2.svg",
  width: 920,
  height: 900,
};

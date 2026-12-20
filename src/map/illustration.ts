export type Illustration = { url: string; width: number; height: number };

/**
 * The island map murals are placed on, managed by the developer. `width`/`height` are its intrinsic size
 * (the SVG viewBox, or the image's pixels). To replace it, add a new versioned file and update this constant.
 * Mural positions survive a re-export with the same composition and aspect ratio; a different drawing
 * means re-placing every mural in the CMS.
 */
export const illustration: Illustration = {
  url: "/media/lanzarote-map-v2.svg",
  width: 920,
  height: 900,
};

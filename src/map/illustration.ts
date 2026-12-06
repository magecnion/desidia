export type Illustration = { url: string; width: number; height: number };

/**
 * The city illustration murals are placed on, stored in R2 and managed by the developer.
 * Upload new exports under a new versioned name and update this constant, including the pixel size.
 * Mural positions survive a re-export with the same composition and aspect ratio.
 */
// TODO: placeholder until the illustration is uploaded.
export const illustration: Illustration = {
  url: "https://pub-3b40b91d880f4ec09b97f93ee6bc36e9.r2.dev/illustration-v1.webp",
  width: 860,
  height: 645,
};

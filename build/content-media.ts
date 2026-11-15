import { createReadStream } from 'node:fs';
import { cp, stat } from 'node:fs/promises';
import { basename, extname, join, relative, sep } from 'node:path';
import type { AstroIntegration } from 'astro';

/** Must match `media_folder` in `public/admin/config.yml`: the CMS links uploads under this path. */
export const MEDIA_PUBLIC_PATH = 'content/media/';

const AUXILIARY_FILES = ['README.md', '.gitkeep'];

const CONTENT_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

/** Publishes the media uploaded through the CMS, which lives outside `public/`, into the build output. */
export function contentMedia(contentDirectory: string): AstroIntegration {
  const mediaDirectory = join(contentDirectory, 'media');
  return {
    name: 'content-media',
    hooks: {
      // Fail before Astro touches the previous output.
      'astro:config:setup': async () => {
        await findMedia(mediaDirectory);
      },
      // In dev, serve the files straight from the content directory, so uploads show up without a restart.
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(`/${MEDIA_PUBLIC_PATH}`, async (request, response, next) => {
          const file = mediaFile(mediaDirectory, request.url ?? '');
          if (!file || !(await stat(file).catch(() => null))?.isFile()) return next();
          response.setHeader('Content-Type', CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream');
          createReadStream(file).pipe(response);
        });
      },
      'astro:build:done': async ({ dir }) => {
        if (!(await findMedia(mediaDirectory))) return;
        await cp(mediaDirectory, new URL(MEDIA_PUBLIC_PATH, dir), {
          recursive: true,
          filter: source => !AUXILIARY_FILES.includes(basename(source)),
        });
      },
    },
  };
}

async function findMedia(directory: string): Promise<boolean> {
  const media = await stat(directory).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (media && !media.isDirectory()) throw new Error('Content media must be a directory');
  return media !== null;
}

/** The media file a request path points to, or `null` if it is auxiliary or escapes the media directory. */
function mediaFile(mediaDirectory: string, url: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(url.split('?')[0]);
  } catch {
    return null;
  }
  const file = join(mediaDirectory, path);
  const inside = relative(mediaDirectory, file);
  if (!inside || inside.startsWith(`..${sep}`) || inside === '..') return null;
  return AUXILIARY_FILES.includes(basename(file)) ? null : file;
}

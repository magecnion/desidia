import type { AstroIntegration } from 'astro';

/** Serves the CMS at `/admin/` in dev, as the deployed site does: Vite only serves `public/` files by exact path. */
export function cmsAdmin(): AstroIntegration {
  return {
    name: 'cms-admin',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((request, _response, next) => {
          const [path, query] = (request.url ?? '').split(/\?(.*)/s);
          if (path === '/admin/') request.url = `/admin/index.html${query === undefined ? '' : `?${query}`}`;
          next();
        });
      },
    },
  };
}

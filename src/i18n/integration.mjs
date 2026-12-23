// Serves every page again under each language's folder (/de/support); the
// middleware then translates it. The 404 page is one file for the whole site.
import { readdirSync } from 'node:fs';
import { TRANSLATED } from './locales.mjs';

const root = new URL('../pages/', import.meta.url);

export default function languages() {
  return {
    name: 'languages',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        const pages = readdirSync(root, { recursive: true })
          .map((file) => file.replaceAll('\\', '/'))
          .filter((file) => file.endsWith('.astro') && file !== '404.astro');
        for (const locale of TRANSLATED) {
          for (const file of pages) {
            const route = file.replace(/\.astro$/, '').replace(/(^|\/)index$/, '');
            injectRoute({ pattern: `/${locale}${route && `/${route}`}`, entrypoint: new URL(file, root), prerender: true });
          }
        }
      },
    },
  };
}

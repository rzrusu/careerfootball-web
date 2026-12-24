import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { LOCALES, localPath } from '../i18n/locales.mjs';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getCollection('blog');
  const paths = ['/', '/beta', '/blog', '/press-kit', '/privacy-policy', '/support', '/terms', ...posts.map((post) => `/blog/${post.id}`)];
  const urls = Object.keys(LOCALES)
    .flatMap((code) => paths.map((path) => `  <url><loc>${new URL(localPath(code, path), site).href}</loc></url>`))
    .join('\n');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};

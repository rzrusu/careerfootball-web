import { defineMiddleware } from 'astro:middleware';
import { splitPath } from './i18n/locales.mjs';
import { translatePage } from './i18n/translate.mjs';

const files = import.meta.glob<Record<string, string>>('./i18n/*.json', { import: 'default', eager: true });

export const onRequest = defineMiddleware(async ({ url }, next) => {
  const response = await next();
  const { locale } = splitPath(url.pathname);
  if (locale === 'en' || !response.headers.get('content-type')?.includes('text/html')) return response;
  const html = translatePage(await response.text(), locale, files[`./i18n/${locale}.json`] ?? {});
  return new Response(html, { status: response.status, headers: response.headers });
});

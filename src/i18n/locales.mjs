// The languages of the site: the same ones as the game. English pages sit at
// the root, the others under their own folder (/de/support).
export const LOCALES = {
  en: { name: 'English', lang: 'en' },
  es: { name: 'Español', lang: 'es' },
  pt: { name: 'Português', lang: 'pt-BR' },
  de: { name: 'Deutsch', lang: 'de' },
  fr: { name: 'Français', lang: 'fr' },
  tr: { name: 'Türkçe', lang: 'tr' },
};

export const TRANSLATED = Object.keys(LOCALES).filter((code) => code !== 'en');

/** '/de/support/' -> { locale: 'de', path: '/support' } */
export function splitPath(pathname) {
  const [, first, rest] = pathname.match(/^\/([^/]*)(.*)$/) ?? [];
  const locale = TRANSLATED.includes(first) ? first : 'en';
  const path = (locale === 'en' ? pathname : rest).replace(/\/$/, '') || '/';
  return { locale, path };
}

/** ('de', '/support#ads') -> '/de/support#ads'. Files, like the press kit zip, have no language. */
export function localPath(locale, href) {
  const path = href.split(/[?#]/)[0];
  if (locale === 'en' || !path.startsWith('/') || path.startsWith('//') || path.split('/').pop().includes('.')) return href;
  return `/${locale}${href === '/' ? '' : href}`;
}

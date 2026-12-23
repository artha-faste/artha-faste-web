import { DEFAULT_LOCALE, LOCALES, ui } from './ui.js';

export function getLocaleFromUrl(url) {
  if (!url) return DEFAULT_LOCALE;
  const pathname = typeof url === 'string' ? url : url.pathname || '/';
  const [, firstSegment] = pathname.split('/');
  if (LOCALES.includes(firstSegment) && firstSegment !== DEFAULT_LOCALE) {
    return firstSegment;
  }
  return DEFAULT_LOCALE;
}

export function useTranslations(locale = DEFAULT_LOCALE) {
  const activeLocale = LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
  return function t(key) {
    return ui[activeLocale]?.[key] ?? ui[DEFAULT_LOCALE]?.[key] ?? key;
  };
}

export function localizePath(path, locale = DEFAULT_LOCALE) {
  if (!path) return locale === DEFAULT_LOCALE ? '/' : `/${locale}/`;
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;

  const normalized = path.startsWith('/') ? path : `/${path}`;
  const stripped = normalized.replace(/^\/en(?=\/|$)/, '') || '/';

  if (locale === DEFAULT_LOCALE) {
    return stripped;
  }

  return stripped === '/' ? `/${locale}/` : `/${locale}${stripped}`;
}

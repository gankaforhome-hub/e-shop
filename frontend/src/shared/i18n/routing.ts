import { defineRouting } from 'next-intl/routing';

export const locales = ['uk', 'en'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'uk';

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: 'as-needed',
  // The URL alone picks the language: `/` is always uk, `/en` en. No redirect by
  // Accept-Language or the NEXT_LOCALE cookie, so link previews (Instagram,
  // Telegram crawlers send `en`) and Google see the page the link names;
  // `hreflang` points searchers to their version
  localeDetection: false,
  // localeCookie: {
  //   name: 'lang',
  //   maxAge: 31536000,
  // },
});

export interface ILanguageOption {
  code: Locale;
  codeTitle: string;
  codeLabel: string;
  ariaLabel: string;
}

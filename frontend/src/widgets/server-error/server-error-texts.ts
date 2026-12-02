import serverErrorEn from '@/dictionaries/en/server-error.json';
import serverErrorUk from '@/dictionaries/uk/server-error.json';
import { type Locale } from '@/shared/i18n/routing';

import { type ServerErrorTexts } from './server-error';

const SERVER_ERROR_TEXTS = {
  uk: serverErrorUk,
  en: serverErrorEn,
} satisfies Record<Locale, ServerErrorTexts>;

/**
 * Error page strings read straight from their own small dictionaries. The
 * error pages can't rely on `NextIntlClientProvider` messages (none exist in
 * `global-error`), and keeping them out of the provider keeps these strings
 * out of every page's RSC payload. Separate files, not `common.json`: the
 * error boundary ships with every page, and a JSON import is bundled whole.
 */
export const getServerErrorTexts = (locale: Locale): ServerErrorTexts =>
  SERVER_ERROR_TEXTS[locale];

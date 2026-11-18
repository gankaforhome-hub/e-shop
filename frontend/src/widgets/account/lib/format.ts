import { type Locale } from '@/shared/i18n/routing';

export const formatDate = (lang: Locale, iso: string) =>
  new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(iso));

export const formatMoney = (lang: Locale, amount: number, currency: string) =>
  new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

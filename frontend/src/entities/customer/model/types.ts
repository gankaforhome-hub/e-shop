import { type Locale } from '@/shared/i18n/routing';

/** The signed-in storefront customer, as the account page shows it. */
export type Customer = {
  id: string;
  email: string;
  /** E.164, e.g. +380671234567 */
  phone: string | null;
  /** Soft verification: the account works without it */
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  /** `YYYY-MM-DD` */
  birthDate: string | null;
  /** Language of the customer's emails */
  locale: Locale;
  /** Opted in to news and offers */
  marketingConsent: boolean;
  /** false: the account only signs in with Google (a password is set via "forgot password") */
  hasPassword: boolean;
  /** The first name is known (Google may send none: the customer adds it once) */
  isProfileComplete: boolean;
};

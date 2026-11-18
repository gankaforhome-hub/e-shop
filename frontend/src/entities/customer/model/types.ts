export const genders = ['female', 'male', 'unspecified'] as const;
export type Gender = (typeof genders)[number];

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
  /** `null` until the API stores it (`GET /user/me` has no such field yet) */
  gender: Gender | null;
  /** `YYYY-MM-DD`; `null` until the API stores it */
  birthDate: string | null;
  /** Opted in to news and offers */
  marketingConsent: boolean;
  /** false: the account only signs in with Google (a password is set via "forgot password") */
  hasPassword: boolean;
  /** Both names are known (Google may send none: the customer completes them once) */
  isProfileComplete: boolean;
};

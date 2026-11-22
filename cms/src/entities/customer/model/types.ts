//INFO Response shapes of `/admin/customers*`, written by hand from the backend DTOs
//INFO (`backend/src/modules/admin-customer/admin-customer.response.ts`).

export type CustomerLocale = 'uk' | 'en';

export type AdminCustomerListItem = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  /** E.164 */
  phone: string | null;
  emailVerified: boolean;
  marketingEmail: boolean;
  hasGoogle: boolean;
  hasPassword: boolean;
  locale: CustomerLocale;
  favoritesCount: number;
  createdAt: string;
};

export type AdminCustomerPage = {
  items: AdminCustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type ConsentType =
  'TERMS' | 'PRIVACY' | 'MARKETING_EMAIL' | 'MARKETING_SMS';

export type ConsentSource =
  'SIGN_UP' | 'GOOGLE' | 'ACCOUNT' | 'CHECKOUT' | 'UNSUBSCRIBE_LINK';

export type AdminConsentEntry = {
  type: ConsentType;
  granted: boolean;
  version: string | null;
  source: ConsentSource;
  /** Only for ADMIN */
  ip: string | null;
  createdAt: string;
};

/** The storefront address contract (`savedAddressSchema`). */
export type CustomerAddress = {
  id: string;
  region: 'ua' | 'international';
  deliveryMethod:
    | 'nova_poshta_branch'
    | 'nova_poshta_locker'
    | 'nova_poshta_courier'
    | 'scheduled_courier'
    | 'international';
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  npPoint: string | null;
  street: string | null;
  house: string | null;
  flat: string | null;
  country: string | null;
  postalCode: string | null;
  address: string | null;
  isDefault: boolean;
};

export type AdminCustomerDetail = AdminCustomerListItem & {
  phoneVerifiedAt: string | null;
  /** `YYYY-MM-DD` */
  birthDate: string | null;
  emailVerifiedAt: string | null;
  updatedAt: string;
  identities: {
    provider: 'GOOGLE';
    email: string;
    createdAt: string;
    lastUsedAt: string | null;
  }[];
  addresses: CustomerAddress[];
  favorites: { sku: string; createdAt: string }[];
  /** Newest first; the current state is the newest row per type */
  consents: AdminConsentEntry[];
};

export type TopFavorite = { sku: string; count: number };

/** Filters of the list, as they travel in the URL. */
export type CustomerListQuery = {
  search?: string;
  verified?: boolean;
  marketing?: boolean;
  google?: boolean;
  page: number;
};

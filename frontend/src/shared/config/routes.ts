//INFO List of static paths

export type ExternalHref =
  `http${'s' | ''}://${string}` | `mailto:${string}` | `tel:${string}`;

export const staticRoutes = {
  home: '/' as const,
  collections: '/collections' as const,
  about: '/about' as const,
  exclusive: '/exclusive' as const,
  releases: '/releases' as const,
  contacts: '/contacts' as const,
  cart: '/cart' as const,
  checkout: '/checkout' as const,
  account: '/account' as const,
  /** One-time step when Google gave no full name */
  accountComplete: '/account/complete' as const,
  accountOrders: '/account/orders' as const,
  accountReturns: '/account/returns' as const,
  accountFavorites: '/account/favorites' as const,
  accountAddresses: '/account/addresses' as const,
  accountPaymentMethods: '/account/payment-methods' as const,
  signIn: '/sign-in' as const,
  signUp: '/sign-up' as const,
  forgotPassword: '/forgot-password' as const,
  /** Landings of email links (`#token=`): password reset and email confirmation */
  resetPassword: '/reset-password' as const,
  verifyEmail: '/verify-email' as const,
};

/** Categories are CMS data (`GET /categories`): new ones need no code change. */
export type CategorySlug = string;

/** Shape guard only; an unknown but well-formed slug yields an empty catalog. */
export const isCategorySlug = (value: unknown): value is CategorySlug =>
  typeof value === 'string' && /^[a-z0-9_-]{1,100}$/.test(value);

export const productSortOptions = [
  'newest',
  'price_asc',
  'price_desc',
] as const;

export type ProductSort = (typeof productSortOptions)[number];

export const isProductSort = (value: unknown): value is ProductSort =>
  typeof value === 'string' &&
  (productSortOptions as readonly string[]).includes(value);

export const InfoSlugs = [
  'faq',
  'payment-delivery',
  'returns-exchanges',
  'public-offer',
  'privacy-policy',
  'terms-conditions',
] as const;

export type InfoSlug = (typeof InfoSlugs)[number];

export const isInfoSlug = (value: unknown): value is InfoSlug =>
  typeof value === 'string' && (InfoSlugs as readonly string[]).includes(value);

type ProductsRoute = '/products' | `/products?${string}`;

export type ProductsSearchParams = {
  category?: CategorySlug | undefined;
  sort?: ProductSort | undefined;
  page?: string | undefined;
  search?: string | undefined;
  /** Catalog filters, already serialized and validated by `@/entities/product`. */
  filters?: Readonly<Record<string, string>> | undefined;
};

//INFO Route handlers (not pages: no locale prefix, never passed to AppLink)
export const apiRoutes = {
  checkout: '/api/checkout',
  leads: '/api/leads',
  cartTitles: '/api/cart/titles',
  search: '/api/search',
  googleStart: '/api/auth/google/start',
  googleCallback: '/api/auth/google/callback',
} as const;

//INFO Functions for dynamic routes
export const dynamicRoutes = {
  /**
   * Sign-in that opens `next` (an own path, checked by `toReturnPath`) afterwards; `favorite`
   * (a SKU a guest tried to save) is saved right after signing in or signing up.
   */
  signInReturn: (next: string, favorite?: string) =>
    `/sign-in?next=${encodeURIComponent(next)}${
      favorite ? `&favorite=${encodeURIComponent(favorite)}` : ''
    }` as const,
  info: (infoSlug: InfoSlug) => `/info/${infoSlug}` as const,
  /** `variantSku` preselects a SKU on the product page (`?variant=`). */
  product: (productSlug: string, variantSku?: string) =>
    variantSku
      ? (`/product/${productSlug}?variant=${encodeURIComponent(variantSku)}` as const)
      : (`/product/${productSlug}` as const),
  /** Confirmation screen; also the LiqPay `result_url` return target. */
  checkoutSuccess: (orderId?: string) =>
    orderId
      ? (`/checkout/success?orderId=${encodeURIComponent(orderId)}` as const)
      : ('/checkout/success' as const),
  /** All collections on `page`; page 1 stays implicit (`/collections`). */
  collectionsPage: (page: number) =>
    page > 1
      ? (`/collections?page=${page}` as const)
      : ('/collections' as const),
  collection: (collectionSlug: string) =>
    `/collection/${collectionSlug}` as const,
  products: (params?: ProductsSearchParams) => {
    if (!params) {
      return '/products' as const;
    }

    const { filters, ...rest } = params;
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...rest, ...filters })) {
      if (value) {
        query.set(key, value);
      }
    }
    const queryString = query.toString();

    return (
      queryString ? `/products?${queryString}` : '/products'
    ) as ProductsRoute;
  },
};

//INFO Getting types from static routes
type ValueOf<T> = T[keyof T];
export type StaticRoutes = ValueOf<typeof staticRoutes>;

//INFO Types of dynamic paths (separately hands or generation)
export type DynamicRoutes = ReturnType<ValueOf<typeof dynamicRoutes>>;

// export type DynamicRoutes =
//   | ReturnType<typeof dynamicRoutes.product>
//   | ReturnType<typeof dynamicRoutes.collection>
//   | ReturnType<typeof dynamicRoutes.products>;

//INFO General type
export type AppRoutes = StaticRoutes | DynamicRoutes;

export const routes = {
  ...staticRoutes,
  ...dynamicRoutes,
};

export type RouteValue = (typeof staticRoutes)[keyof typeof staticRoutes];

export function createRoute(path: string): AppRoutes {
  return path as AppRoutes;
}

/**
 * An internal path typed in the CMS (banner links): not one of the known routes, so it only
 * exists after `isCmsPath` checked it.
 */
export type CmsPath = `/${string}` & { readonly __brand: 'CmsPath' };

// "/" and then anything but a second slash ("//host" is another site) or whitespace
const CMS_PATH = /^\/(?!\/)\S*$/;

/** `/products`, `/info/delivery`; not `//host` or anything with spaces. */
export const isCmsPath = (value: string): value is CmsPath =>
  CMS_PATH.test(value);

const MAX_RETURN_PATH_LENGTH = 512;

/**
 * The `?next=` target after sign-in, accepted only as an own path: `/account/favorites` passes;
 * `//host`, `/\host` (browsers read it as `//host`), absolute URLs and whitespace don't, so the
 * parameter can't become an open redirect. `undefined` = use the default page.
 */
export const toReturnPath = (value: unknown): CmsPath | undefined =>
  typeof value === 'string' &&
  value.length <= MAX_RETURN_PATH_LENGTH &&
  !value.includes('\\') &&
  isCmsPath(value)
    ? value
    : undefined;

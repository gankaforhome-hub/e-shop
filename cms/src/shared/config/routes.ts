//INFO Typed internal paths of the CMS, grouped by README block. Locale-agnostic:
//INFO AppLink and the i18n router add the locale prefix.

export type ExternalHref =
  `http${'s' | ''}://${string}` | `mailto:${string}` | `tel:${string}`;

/** In-page anchors (skip link, table of contents). */
export type HashHref = `#${string}`;

export const routes = {
  home: '/',
  auth: {
    login: '/login',
    acceptInvite: '/accept-invite',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
  },
  // Needs a session, so it stays out of the public `auth` paths
  securityKey: '/security-key',
  marketing: {
    dashboard: '/marketing/dashboard',
    analytics: '/marketing/analytics',
    orders: '/marketing/orders',
    customers: '/marketing/customers',
    /** The list with its search, filters and page (`URLSearchParams` string, no "?"). */
    customersQuery: (query: string) => `/marketing/customers?${query}` as const,
    customer: (id: string) => `/marketing/customers/${id}` as const,
    inventory: '/marketing/inventory',
    reports: '/marketing/reports',
  },
  catalog: {
    collections: '/catalog/collections',
    newCollection: '/catalog/collections/new',
    collection: (id: string) => `/catalog/collections/${id}` as const,
    seasons: '/catalog/seasons',
    salesChannels: '/catalog/sales-channels',
    categories: '/catalog/categories',
    newCategory: '/catalog/categories/new',
    /** A new site category prefilled from a CRM category (mirror row id). */
    newCategoryFrom: (externalId: string) =>
      `/catalog/categories/new?external=${encodeURIComponent(externalId)}` as const,
    category: (id: string) => `/catalog/categories/${id}` as const,
    products: '/catalog/products',
    /** The list with its search, filters and page (`URLSearchParams` string, no "?"). */
    productsQuery: (query: string) => `/catalog/products?${query}` as const,
    newProduct: '/catalog/products/new',
    productsOrder: '/catalog/products/order',
    product: (id: string) => `/catalog/products/${id}` as const,
    attributes: '/catalog/attributes',
    newAttribute: '/catalog/attributes/new',
    attribute: (key: string) =>
      `/catalog/attributes/${encodeURIComponent(key)}` as const,
  },
  content: {
    /** Overview of the home page blocks below. */
    home: '/content/home',
    homeRecommended: '/content/home/recommended',
    homeNewCollection: '/content/home/new-collection',
    newHomeNewCollection: '/content/home/new-collection/new',
    homeNewCollectionEntry: (id: string) =>
      `/content/home/new-collection/${id}` as const,
    banners: '/content/home/banners',
    newBanner: '/content/home/banners/new',
    banner: (id: string) => `/content/home/banners/${id}` as const,
    pages: '/content/pages',
    blog: '/content/blog',
    forms: '/content/forms',
  },
  settings: '/settings',
  /** Root only */
  audit: '/settings/audit',
  auditQuery: (query: string) => `/settings/audit?${query}` as const,
  account: '/account',
  help: '/help',
} as const;

/**
 * Every path of a route tree: string leaves plus the return type of path
 * helpers, so a typed helper such as
 * `product: (id: string) => \`/catalog/products/${id}\` as const`
 * joins `AppRoutes` without touching this type.
 */
type RouteLeaves<T> = T extends string
  ? T
  : T extends (...args: never[]) => infer Path
    ? Path
    : { [Key in keyof T]: RouteLeaves<T[Key]> }[keyof T];

export type AppRoutes = RouteLeaves<typeof routes>;

import { type Media } from '@/entities/media';

/*
 * Responses of `/admin/products*` and `/admin/attributes`, written by hand from Swagger
 * (backend `modules/product/product.responses.ts`). Dates arrive as ISO strings, prices in kopecks.
 */

export type ProductLocale = 'uk' | 'en';

export const PRODUCT_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** In stock (a variant has stock left) → open for pre-order → sold out (backend `getAvailability`). */
export type ProductAvailability = 'in_stock' | 'pre_order' | 'out_of_stock';

/** Badges set by hand ("new" until `newUntil`); "sale" and "pre-order" are computed. */
export const PRODUCT_BADGES = ['NEW', 'LIMITED', 'MOST_POPULAR'] as const;
export type ProductBadge = (typeof PRODUCT_BADGES)[number];

/** What the list filters by: the manual badges + the computed pre-order (the API's rule). */
export const PRODUCT_LIST_BADGES = [...PRODUCT_BADGES, 'PRE_ORDER'] as const;
export type ProductListBadge = (typeof PRODUCT_LIST_BADGES)[number];

export const MEDIA_FITS = ['COVER', 'CONTAIN'] as const;
export type MediaFit = (typeof MEDIA_FITS)[number];

export const ATTRIBUTE_TYPES = [
  'ENUM',
  'MULTI_ENUM',
  'NUMBER',
  'BOOLEAN',
] as const;
export type AttributeType = (typeof ATTRIBUTE_TYPES)[number];
export const ATTRIBUTE_LEVELS = ['PRODUCT', 'VARIANT'] as const;
export type AttributeLevel = (typeof ATTRIBUTE_LEVELS)[number];

/** Units of a NUMBER attribute (backend `ATTRIBUTE_UNITS`; the storefront has a template for each). */
export const ATTRIBUTE_UNITS = [
  'cm',
  'mm',
  'ml',
  'l',
  'g',
  'h',
  'pcs',
  'persons',
] as const;
export type AttributeUnit = (typeof ATTRIBUTE_UNITS)[number];

/** `LocalizedTextResponse` */
export type LocalizedText = { languageCode: ProductLocale; text: string };

/** `AttributeValueOptionResponse` */
export type AttributeOption = {
  id: string;
  valueKey: string;
  /** CSS hex of a colour value */
  swatch: string | null;
  sortOrder: number;
  labels: LocalizedText[];
  /** Products and variants that store it (a used value can't be deleted) */
  usageCount: number;
};

/** `AttributeResponse`: an attribute of the dictionary. */
export type Attribute = {
  key: string;
  type: AttributeType;
  level: AttributeLevel;
  /** NUMBER only: one of `ATTRIBUTE_UNITS` */
  unit: string | null;
  isFilterable: boolean;
  sortOrder: number;
  names: LocalizedText[];
  values: AttributeOption[];
  /** The categories that have it and its place in their form */
  categories: { categoryId: string; sortOrder: number }[];
  /** Stored values of products and variants (a used attribute can't be deleted) */
  usageCount: number;
};

/** `AttributeValueResponse` / `AttributeValueDto`: the field of the attribute's type is set. */
export type AttributeValue = {
  key: string;
  valueKeys?: string[];
  number?: number;
  flag?: boolean;
};

/** `ProductTranslationResponse` */
export type AdminProductTranslation = {
  languageCode: ProductLocale;
  title: string;
  description: string;
  /** `key`: what a seeded row describes (the storefront skips one an attribute already shows) */
  characteristics: { key?: string; name: string; value: string }[];
  /** "Care and use"; null: the category's text */
  care: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

/** `AdminVariantResponse` */
export type AdminVariant = {
  id: string;
  sku: string;
  /** Sent to the CRM: SKU and attributes are read-only */
  skuLocked: boolean;
  price: number;
  compareAtPrice: number | null;
  sortOrder: number;
  isActive: boolean;
  allowPreorder: boolean;
  /** YYYY-MM-DD */
  preorderUntil: string | null;
  /** Copy of the CRM stock (typed here only without a CRM) */
  stock: number;
  /** Held by the CRM's orders */
  crmReserved: number;
  reserved: number;
  weightGrams: number | null;
  attributes: AttributeValue[];
  mediaIds: string[];
};

export type ProductCategoryRef = {
  id: string;
  slug: string;
  title: string | null;
  skuCode: string | null;
};

export type ProductCollectionRef = {
  id: string;
  slug: string;
  title: string | null;
  skuPrefix: string;
};

/** `ProductCrmResponse` (backend product.responses.ts) */
export type ProductCrmState =
  'off' | 'none' | 'pending' | 'synced' | 'failed' | 'gone';

export type ProductCrm = {
  /** off: no CRM; none: never queued (saved before the CRM, archived, no active variant); pending: queued or running */
  state: ProductCrmState;
  /** The last CRM error, also while retrying */
  error: string | null;
  syncedAt: string | null;
  /** The CRM's product id */
  externalId: string | null;
};

/** `CrmSyncStatusResponse` (backend crm/crm.responses.ts): the last reconciliation runs */
export type CrmSyncRun = {
  id: string;
  startedAt: string;
  /** null: still running */
  finishedAt: string | null;
  checked: number;
  changed: number;
  repriced: number;
  errors: { sku: string; issue: 'unknown' | 'archived' | 'missing' }[];
};

export type CrmSyncStatus = { provider: string; runs: CrmSyncRun[] };

/** `SalesChannelRefResponse`: where a product is sold (the site, Instagram, a shop…). */
export type SalesChannel = {
  id: string;
  /** `site`: the storefront channel (can't be deleted); null: any other */
  key: string | null;
  name: string;
};

/** `AdminSalesChannelResponse` */
export type AdminSalesChannel = SalesChannel & {
  /** A comment for the team; CMS only */
  description: string | null;
  /** The KeyCRM channels list has this name; null: nothing to check (no CRM or a text field) */
  inCrm: boolean | null;
  sortOrder: number;
  /** Only an unused channel can be deleted */
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

/** `AdminProductResponse` */
export type AdminProduct = {
  id: string;
  slug: string;
  status: ProductStatus;
  /** In the site channel: the storefront may show it */
  showOnSite: boolean;
  /** Sales channels, the site included, in the channel order */
  channels: SalesChannel[];
  category: ProductCategoryRef;
  collection: ProductCollectionRef;
  /** Product number in its collection (SKU segment) */
  skuSequence: number;
  badges: ProductBadge[];
  /** "New" shows until this instant; null: no end */
  newUntil: string | null;
  publishedAt: string | null;
  /** uk first */
  translations: AdminProductTranslation[];
  /** Ordered; the first is the lead image */
  media: { media: Media; objectFit: MediaFit }[];
  attributes: AttributeValue[];
  /** Selector order */
  variants: AdminVariant[];
  /** "You may also like" picked by hand, ordered */
  recommendedIds: string[];
  crm: ProductCrm;
  createdAt: string;
  updatedAt: string;
};

/** `AdminProductListItem` */
export type AdminProductListItem = {
  id: string;
  slug: string;
  status: ProductStatus;
  /** In the site channel: the storefront may show it */
  showOnSite: boolean;
  /** Sales channels, the site included, in the channel order */
  channels: SalesChannel[];
  title: string | null;
  /** Has English texts (without them the storefront shows the Ukrainian ones on /en) */
  hasEnglish: boolean;
  image: Media | null;
  category: ProductCategoryRef;
  collection: ProductCollectionRef;
  skus: string[];
  minPrice: number | null;
  maxPrice: number | null;
  /** Active variants as the storefront sees them (backend `getAvailability`) */
  availability: ProductAvailability;
  createdAt: string;
  updatedAt: string;
};

/** `AdminProductListResponse` */
export type AdminProductPage = {
  items: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: number;
};

/** The list filters in the URL (`AdminProductListQueryDto`). */
export type ProductListQuery = {
  search?: string;
  categoryId?: string;
  collectionId?: string;
  status?: ProductStatus;
  badge?: ProductListBadge;
  /** Only products without texts in this language */
  missing?: 'en';
  /** Only the products in this sales channel (id) */
  channel?: string;
  crm?: 'missing';
  /** CMS list order (not the storefront one); none = recently updated first */
  sort?: ProductListSort;
  dir?: SortDirection;
  page: number;
};

/** `PRODUCT_LIST_SORTS` of the backend DTO */
export const PRODUCT_LIST_SORTS = [
  'updated',
  'created',
  'title',
  'sku',
  'price',
] as const;
export type ProductListSort = (typeof PRODUCT_LIST_SORTS)[number];
export type SortDirection = 'asc' | 'desc';

/** Dates start with the newest, texts and prices from the start of the alphabet / the cheapest. */
export const defaultSortDirection = (sort: ProductListSort): SortDirection =>
  sort === 'updated' || sort === 'created' ? 'desc' : 'asc';

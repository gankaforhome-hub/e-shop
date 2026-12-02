import { type Media } from '@/entities/media';

/*
 * Responses of `/admin/categories*`, written by hand from Swagger
 * (backend `modules/category/category.responses.ts`).
 */

export type CategoryLocale = 'uk' | 'en';

/** `CategoryTranslationResponse` */
export type AdminCategoryTranslation = {
  languageCode: CategoryLocale;
  title: string;
  description: string;
  imageAlt: string | null;
  /** "Care and use" of its products without a text of their own */
  care: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

/** `CategoryExternalLinkResponse`: the CRM category a site category is linked to. */
export type CategoryExternalLink = {
  id: string;
  /** e.g. "keycrm" */
  provider: string;
  externalId: string;
  /** Name in the CRM, read-only */
  name: string;
  /** The last complete import no longer had it */
  missingAt: string | null;
};

/** `AdminCategoryResponse` */
export type AdminCategory = {
  id: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  /** SKU segment of its products (2-3 Latin capitals); fixed once it has products */
  skuCode: string | null;
  /** Products in it, any status */
  productCount: number;
  image: Media | null;
  external: CategoryExternalLink | null;
  /** uk first */
  translations: AdminCategoryTranslation[];
  createdAt: string;
  updatedAt: string;
};

/** `ExternalCategoryResponse`: a CRM category and the site category it feeds. */
export type ExternalCategory = CategoryExternalLink & {
  lastSeenAt: string;
  category: { id: string; slug: string; title: string | null } | null;
};

/** `ExternalCategoryListResponse`; `provider: null` = no CRM configured, the import is off. */
export type ExternalCategoryList = {
  provider: string | null;
  items: ExternalCategory[];
};

/** `CategoryImportResponse` */
export type CategoryImportSummary = {
  provider: string;
  total: number;
  added: number;
  missing: number;
};

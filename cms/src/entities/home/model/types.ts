import { type BannerLinkTarget, type BannerLocale } from '@/entities/banner';
import { type Media } from '@/entities/media';
import { type ProductAvailability } from '@/entities/product';

/** Cards of the home "Recommended" block (backend `HOME_FEATURED_LIMIT`). */
export const HOME_FEATURED_LIMIT = 8;

/** Same states as the product list (`ProductAvailability`). */
export type HomeProductAvailability = ProductAvailability;

/** A product the editor can pin (backend `HomeFeaturedProductResponse`). */
export type HomeFeaturedProduct = {
  id: string;
  /** uk title */
  title: string | null;
  /** First SKU */
  sku: string | null;
  image: Media | null;
  /** Shown on the storefront now */
  visible: boolean;
  /** Carries the NEW badge now */
  isNew: boolean;
  /** Active variants as the storefront sees them */
  availability: HomeProductAvailability;
  publishedAt: string | null;
};

/** `GET /admin/home/featured` (backend `HomeFeaturedResponse`). */
export type HomeFeatured = {
  /** The block's own list, in order; empty: the site shows new products automatically */
  productIds: string[];
  /** Every product that is not archived (plus listed archived ones), in the storefront order */
  products: HomeFeaturedProduct[];
};

/** `HomeNewCollectionTextResponse`: every text optional. */
export type HomeNewCollectionText = {
  languageCode: BannerLocale;
  subtitle: string | null;
  teaser: string | null;
};

/**
 * An entry of `GET /admin/home/new-collections` (backend `AdminHomeNewCollectionResponse`): a
 * draft of the "New collection" block below "Recommended"; at most one is shown.
 */
export type HomeNewCollection = {
  id: string;
  collection: BannerLinkTarget | null;
  leftImage: Media | null;
  rightImage: Media | null;
  /** `YYYY-MM-DD` */
  releaseDate: string | null;
  /** The one chosen for the storefront */
  isActive: boolean;
  /** On the storefront now (chosen and its collection visible) */
  live: boolean;
  /** uk first */
  translations: HomeNewCollectionText[];
  createdAt: string;
  updatedAt: string;
};

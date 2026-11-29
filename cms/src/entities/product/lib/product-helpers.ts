import { type Media } from '@/entities/media';

import {
  PRODUCT_STATUSES,
  type AdminProduct,
  type LocalizedText,
  type ProductListQuery,
  type ProductLocale,
  type ProductStatus,
} from '../model/types';

/** The uk title (the storefront's fallback), or the slug of a product without one. */
export const getProductTitle = ({ translations, slug }: AdminProduct) =>
  translations.find(t => t.languageCode === 'uk')?.title ?? slug;

/** A label in the page language, else uk, else the given fallback. */
export const pickText = (
  texts: LocalizedText[],
  locale: string,
  fallback: string,
) =>
  texts.find(t => t.languageCode === locale)?.text ??
  texts.find(t => t.languageCode === ('uk' satisfies ProductLocale))?.text ??
  fallback;

/** Kopecks → "1 200 ₴" (kopecks shown only when there are any). */
export const formatPrice = (kopecks: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'UAH',
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);

// List thumbnails are 48 px: the narrowest variant twice as wide covers 2x screens
const THUMB_MIN_WIDTH = 96;

/** The smallest image variant that is sharp in a list row. */
export const getMediaThumbnail = (media: Media | null) =>
  media?.variants.find(variant => variant.width >= THUMB_MIN_WIDTH) ??
  media?.variants.at(-1);

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOf = (value: string | string[] | undefined) => {
  const text = first(value);
  return text && UUID.test(text) ? text : undefined;
};
const isStatus = (value: unknown): value is ProductStatus =>
  PRODUCT_STATUSES.some(status => status === value);

/** URL → list filters; anything unexpected is dropped, the API checks again. */
export function parseProductListQuery(params: SearchParams): ProductListQuery {
  const search = first(params.search)?.trim().slice(0, 100);
  const status = first(params.status);
  const categoryId = uuidOf(params.categoryId);
  const collectionId = uuidOf(params.collectionId);
  const page = Number.parseInt(first(params.page) ?? '', 10);

  return {
    ...(search && { search }),
    ...(categoryId && { categoryId }),
    ...(collectionId && { collectionId }),
    ...(isStatus(status) && { status }),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

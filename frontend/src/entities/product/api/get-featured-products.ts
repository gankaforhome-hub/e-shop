import { cacheTag } from 'next/cache';

import 'server-only';

import { cacheTags } from '@/shared/config/cache-tags';
import { type Locale } from '@/shared/i18n/routing';

import { getLocalizedProducts } from './get-products';
import { mapProductToDefaultCard } from '../lib/product-mapper';
import { type ProductCardDTO } from '../model/product-card.dto';
import { type LocalizedProduct } from '../model/types';

/** Two rows of four on a wide screen (mirror of the backend `HOME_FEATURED_LIMIT`). */
export const HOME_FEATURED_LIMIT = 8;

/** Cards per row on a wide screen: the block shows whole rows. */
const ROW = 4;

const isNew = (product: LocalizedProduct) =>
  product.badges.some(badge => badge.id === 'new');

/** Newest publication first (`createdAt` holds the first publication). */
const byNewest = (a: LocalizedProduct, b: LocalizedProduct) =>
  Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '');

/**
 * The home "Recommended" block. The CMS list (`homePosition`): its products in order, in whole rows
 * of four (4 or 8). Without a list, or with fewer than 4 of its products visible: the products with
 * the NEW badge, the newest first, then the newest others, in whole rows of four (fewer than 4
 * products: none, the block hides). Hidden products are not in `getLocalizedProducts`, so a hidden
 * one simply drops out. Mirror of the CMS `getHomePreview` (cms `entities/home`): keep in step.
 * User-agnostic cards (`isFavorite: false`); callers merge per-user state.
 */
export async function getFeaturedProducts(
  lang: Locale,
  limit = HOME_FEATURED_LIMIT,
): Promise<ProductCardDTO[]> {
  'use cache';
  // No cacheLife: inherits from the backend reads, see AGENTS.md §11 (Backend outages)
  cacheTag(cacheTags.products);

  const products = await getLocalizedProducts(lang);
  // Whole rows only: 4 or 8 cards
  const wholeRows = (items: LocalizedProduct[]) => {
    const count = Math.min(items.length, Math.max(0, limit));
    return items.slice(0, count - (count % ROW));
  };

  const listed = wholeRows(
    products
      .filter(product => product.homePosition !== undefined)
      .toSorted((a, b) => (a.homePosition ?? 0) - (b.homePosition ?? 0)),
  );
  if (listed.length > 0) {
    return listed.map(mapProductToDefaultCard);
  }

  const newest = products.toSorted(byNewest);
  return wholeRows([
    ...newest.filter(isNew),
    ...newest.filter(product => !isNew(product)),
  ]).map(mapProductToDefaultCard);
}

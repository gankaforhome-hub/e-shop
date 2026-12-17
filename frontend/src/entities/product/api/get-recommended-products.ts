import { cacheTag } from 'next/cache';

import 'server-only';

import { cacheTags } from '@/shared/config/cache-tags';
import { type Locale } from '@/shared/i18n/routing';

import { getLocalizedProducts } from './get-products';
import { mapProductToDefaultCard, STOCK_PRIORITY } from '../lib/product-mapper';
import { type ProductCardDTO } from '../model/product-card.dto';
import { type LocalizedProduct } from '../model/types';

/**
 * `collection`: same primary collection only; `related`: everything else
 * (same category first, then the rest); `all`: both, collection first.
 */
export type RecommendationGroup = 'collection' | 'related' | 'all';

export type GetRecommendedProductsParams = {
  /** The product being viewed; never recommended to itself. */
  productId: string;
  lang: Locale;
  group?: RecommendationGroup;
  limit?: number;
};

const isInGroup = (relevance: number, group: RecommendationGroup) =>
  group === 'all' || (group === 'collection') === (relevance === 0);

/** Relevance tier: same collection → same category → everything else. */
const getRelevance = (
  candidate: LocalizedProduct,
  source: LocalizedProduct,
) => {
  if (candidate.primaryCollectionSlug === source.primaryCollectionSlug) {
    return 0;
  }
  return candidate.category.id === source.category.id ? 1 : 2;
};

/** Stock priority of the card's SKU (in stock first, sold out last). */
const cardStockPriority = (card: ProductCardDTO) =>
  STOCK_PRIORITY[card.variant.stock.status];

/**
 * Recommended products for a PDP: one card per product. With `group: 'all'` the products picked
 * in the CMS (`recommendedIds`, visible ones only) come first, in their order; the rest is ranked
 * by relevance tier, then availability (stable within a tier, so catalog order breaks ties).
 *
 * The single data entry point for recommendations: the UI only consumes `ProductCardDTO[]`.
 * Returns user-agnostic cards (`isFavorite: false`); callers merge per-user state.
 */
export async function getRecommendedProducts({
  productId,
  lang,
  group = 'all',
  limit = 4,
}: GetRecommendedProductsParams): Promise<ProductCardDTO[]> {
  'use cache';
  // No cacheLife: inherits from the backend reads (≤ default 15 min), so an
  // outage fallback (1 min) isn't pinned here for hours. See AGENTS.md §11.
  cacheTag(cacheTags.products);

  const products = await getLocalizedProducts(lang);
  const source = products.find(p => p.id === productId);
  if (!source) {
    return [];
  }

  // `getLocalizedProducts` holds only visible products, so hidden picks drop out here
  const byId = new Map(products.map(product => [product.id, product]));
  const picked =
    group === 'all'
      ? (source.recommendedIds ?? []).flatMap(id => {
          const product = byId.get(id);
          return product && product.id !== productId ? [product] : [];
        })
      : [];
  const pickedIds = new Set(picked.map(product => product.id));

  const ranked = products
    .filter(p => p.id !== productId && !pickedIds.has(p.id))
    .map(product => ({
      relevance: getRelevance(product, source),
      product,
    }))
    .filter(({ relevance }) => isInGroup(relevance, group))
    .map(({ relevance, product }) => ({
      relevance,
      card: mapProductToDefaultCard(product),
    }))
    .toSorted(
      (a, b) =>
        a.relevance - b.relevance ||
        cardStockPriority(a.card) - cardStockPriority(b.card),
    )
    .map(({ card }) => card);

  return [...picked.map(mapProductToDefaultCard), ...ranked].slice(
    0,
    Math.max(0, limit),
  );
}

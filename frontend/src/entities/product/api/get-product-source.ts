import { cacheLife, cacheTag } from 'next/cache';

import 'server-only';

import { backendGet } from '@/shared/api/backend';
import { failOnBuild, logBackendFallback } from '@/shared/api/backend-fallback';
import { cacheTags } from '@/shared/config/cache-tags';

import { mapApiProduct } from '../lib/map-api-product';
import { productListResponseSchema } from '../model/api-types';
import { type Product, type ProductTranslation } from '../model/types';

/** Every published product and its translation rows, as the catalog DAL works with them. */
export type ProductSource = {
  products: Product[];
  translations: ProductTranslation[];
};

/**
 * `GET /products` once for every locale (search matches all of them). Strict: API failures throw
 * (a stale entry keeps being served).
 */
async function loadProductSource(): Promise<ProductSource> {
  'use cache';
  cacheLife('hours');
  cacheTag(cacheTags.products);

  const result = await backendGet('products');
  if (!result.ok) {
    throw new Error(`GET /products failed with ${result.status}`);
  }

  const products: Product[] = [];
  const translations: ProductTranslation[] = [];
  for (const item of productListResponseSchema.parse(result.data)) {
    const mapped = mapApiProduct(item);
    products.push(mapped.product);
    translations.push(...mapped.translations);
  }
  return { products, translations };
}

/**
 * `loadProductSource` that never fails the page: with the API down the catalog is empty (its
 * "coming soon" state) and retries within a minute.
 */
export async function getProductSource(): Promise<ProductSource> {
  'use cache';
  cacheTag(cacheTags.products);

  try {
    const source = await loadProductSource();
    cacheLife('hours');
    return source;
  } catch (error) {
    failOnBuild(error);
    logBackendFallback('products', error);
    cacheLife('minutes');
    return { products: [], translations: [] };
  }
}

import { type ReactNode } from 'react';

import { getProducts, type GetProductsParams } from '@/entities/product';
import {
  getFavoriteSkus,
  withFavorites,
} from '@/features/add-to-favorite/server';

import { ProductGrid } from './product-grid';

interface ProductGridLoaderProps {
  query: GetProductsParams;
  limit?: number;
  /** Rendered instead of the grid when the slice has no products. */
  emptyState?: ReactNode;
}

/**
 * Fetches a cached catalog slice and merges the customer's favorites (request time).
 * Render inside `<Suspense fallback={<ProductGridSkeleton />}>`.
 */
export async function ProductGridLoader({
  query,
  limit,
  emptyState = null,
}: ProductGridLoaderProps) {
  const [{ data }, favoriteIds] = await Promise.all([
    getProducts(query),
    getFavoriteSkus(),
  ]);

  if (data.length === 0) {
    return emptyState;
  }

  return (
    <ProductGrid
      products={withFavorites(data, favoriteIds)}
      lang={query.lang}
      {...(limit !== undefined && { limit })}
    />
  );
}

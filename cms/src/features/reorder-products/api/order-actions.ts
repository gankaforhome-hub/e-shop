'use server';

import { apiRequest } from '@/shared/api/api-client';

export type ProductOrderErrorKey =
  'stale' | 'forbidden' | 'tooManyRequests' | 'serverError';

export type ProductOrderResult =
  { ok: true } | { ok: false; error: ProductOrderErrorKey };

/**
 * Saves the order of every product (`sortOrder` = 1-based position). The API refuses a list
 * that misses or adds a product, which means someone changed the catalog meanwhile.
 */
export async function saveProductOrderAction(
  ids: string[],
): Promise<ProductOrderResult> {
  const result = await apiRequest<void>('/admin/products/order', {
    method: 'PATCH',
    json: { ids },
  });
  if (result.ok) {
    return { ok: true };
  }

  const byStatus: Partial<Record<number, ProductOrderErrorKey>> = {
    400: 'stale',
    401: 'forbidden',
    403: 'forbidden',
    429: 'tooManyRequests',
  };
  return { ok: false, error: byStatus[result.status] ?? 'serverError' };
}

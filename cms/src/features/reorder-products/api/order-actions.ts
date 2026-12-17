'use server';

import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';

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

  return {
    ok: false,
    error: statusErrorKey(result.status, {
      400: 'stale',
    }),
  };
}

'use server';

import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';

export type OrderErrorKey =
  'stale' | 'forbidden' | 'tooManyRequests' | 'serverError';

export type OrderActionResult =
  { ok: true } | { ok: false; error: OrderErrorKey };

/**
 * Saves the order of every collection (`sortOrder` = 1-based position). The API refuses a
 * list that misses or adds a collection, which means someone changed the list meanwhile.
 */
export async function saveCollectionOrderAction(
  ids: string[],
): Promise<OrderActionResult> {
  const result = await apiRequest<void>('/admin/collections/order', {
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

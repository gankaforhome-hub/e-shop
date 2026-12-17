'use server';

import { z } from 'zod';

import { HOME_FEATURED_LIMIT } from '@/entities/home';
import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';

export type HomeFeaturedErrorKey =
  'notFound' | 'forbidden' | 'tooManyRequests' | 'serverError';

export type HomeFeaturedResult =
  { ok: true } | { ok: false; error: HomeFeaturedErrorKey };

const productIdsSchema = z
  .array(z.string().uuid())
  .max(HOME_FEATURED_LIMIT)
  .refine(ids => new Set(ids).size === ids.length);

/** Replaces the pinned products of the home "Recommended" block (ordered ids). */
export async function saveHomeFeaturedAction(
  productIds: string[],
): Promise<HomeFeaturedResult> {
  const parsed = productIdsSchema.safeParse(productIds);
  if (!parsed.success) {
    return { ok: false, error: 'serverError' };
  }

  const result = await apiRequest<void>('/admin/home/featured', {
    method: 'PUT',
    json: { productIds: parsed.data },
  });
  if (result.ok) {
    return { ok: true };
  }

  return {
    ok: false,
    error: statusErrorKey(result.status, {
      // A product was deleted meanwhile
      400: 'notFound',
    }),
  };
}

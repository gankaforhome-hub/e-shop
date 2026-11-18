'use server';

import { refresh } from 'next/cache';
import { cookies } from 'next/headers';

import { customerRequest } from '@/shared/api/auth-api';
import { ACCESS_TOKEN_COOKIE } from '@/shared/lib/session';

import { favoriteVariantIdSchema } from '../model/favorite.schema';

/** `unauthenticated`: a guest (or an ended session): the button sends them to sign in. */
export type ToggleFavoriteResult =
  { ok: true } | { ok: false; reason: 'unauthenticated' | 'failed' };

/** Saves (`favorite: true`) or removes one SKU in the signed-in customer's favorites. */
export async function toggleFavorite(
  variantId: string,
  favorite: boolean,
): Promise<ToggleFavoriteResult> {
  const id = favoriteVariantIdSchema.safeParse(variantId);
  if (!id.success) {
    return { ok: false, reason: 'failed' };
  }

  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return { ok: false, reason: 'unauthenticated' };
  }

  const result = await customerRequest(
    `/user/me/favorites/${encodeURIComponent(id.data)}`,
    { method: favorite ? 'POST' : 'DELETE', accessToken },
  );
  if (!result.ok) {
    return {
      ok: false,
      reason: result.status === 401 ? 'unauthenticated' : 'failed',
    };
  }

  // Hearts and the favorites grid re-render with the saved state
  refresh();
  return { ok: true };
}

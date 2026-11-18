import 'server-only';

import { addFavoriteRequest } from '@/shared/api/auth-api';
import { routes, toReturnPath } from '@/shared/config/routes';

import { pendingFavoriteSchema } from '../model/auth.schema';
import { type ReturnTarget } from '../model/return-target';

/**
 * Finishes what the guest started, once the session exists: saves the pending favorite
 * (best effort: a failure must not block signing in) and returns the page to open, `next`
 * when it is an own path, otherwise the account page.
 */
export async function completeReturn(
  { next, favorite }: ReturnTarget,
  accessToken: string,
) {
  const variantId = pendingFavoriteSchema.safeParse(favorite);
  if (variantId.success) {
    await addFavoriteRequest(variantId.data, accessToken).catch(() => null);
  }
  return toReturnPath(next) ?? routes.account;
}

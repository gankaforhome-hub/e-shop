import { cache } from 'react';

import 'server-only';

import { getCustomerCollection } from '@/shared/api/get-customer-collection';

import { favoriteSchema } from '../model/favorite.schema';

/**
 * Variant ids the signed-in customer saved (`GET /user/me/favorites`), newest first.
 * Empty for guests and while the endpoint does not exist. Once per request (`cache`), so every
 * grid on a page shares one call. Reads cookies: call it inside `<Suspense>`.
 */
export const getFavoriteIds = cache(
  async (): Promise<ReadonlySet<string>> =>
    new Set(
      (await getCustomerCollection('/user/me/favorites', favoriteSchema)).map(
        favorite => favorite.variantId,
      ),
    ),
);

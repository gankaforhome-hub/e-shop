import { cookies } from 'next/headers';

import 'server-only';

import {
  getLocalizedProducts,
  mapProductToDefaultCard,
  type ProductCardDTO,
} from '@/entities/product';
import { type Locale } from '@/shared/i18n/routing';

import {
  parseRecentlyViewed,
  RECENTLY_VIEWED_COOKIE,
} from '../lib/recently-viewed-cookie';

/**
 * The visitor's recently viewed products (`recently_viewed` cookie), the last viewed first, as
 * catalog cards, without `excludeIds` and products the site no longer shows. User-agnostic cards
 * (`isFavorite: false`). Reads cookies: call it inside `<Suspense>`.
 */
export async function getRecentlyViewedCards(
  lang: Locale,
  { excludeIds, limit }: { excludeIds: readonly string[]; limit: number },
): Promise<ProductCardDTO[]> {
  const ids = parseRecentlyViewed(
    (await cookies()).get(RECENTLY_VIEWED_COOKIE)?.value,
  ).filter(id => !excludeIds.includes(id));
  if (ids.length === 0) {
    return [];
  }

  // Cached for everyone: the cookie only picks from it
  const products = await getLocalizedProducts(lang);
  const byId = new Map(products.map(product => [product.id, product]));
  return ids
    .flatMap(id => byId.get(id) ?? [])
    .slice(0, limit)
    .map(mapProductToDefaultCard);
}

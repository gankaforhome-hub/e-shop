'use client';

import { useEffect } from 'react';

import {
  addRecentlyViewed,
  parseRecentlyViewed,
  RECENTLY_VIEWED_COOKIE,
  RECENTLY_VIEWED_MAX_AGE,
  serializeRecentlyViewed,
} from '../lib/recently-viewed-cookie';

interface RecordProductViewProps {
  productId: string;
}

const readCookie = (name: string) =>
  document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/**
 * Remembers the viewed product in the `recently_viewed` cookie (no request, renders nothing). The
 * next product page reads it on the server. The page that records a view never shows itself in
 * the block, so writing after paint is enough.
 */
export function RecordProductView({ productId }: RecordProductViewProps) {
  // Effect: writes to the browser cookie store (external sync), once per viewed product
  useEffect(() => {
    const ids = addRecentlyViewed(
      parseRecentlyViewed(readCookie(RECENTLY_VIEWED_COOKIE)),
      productId,
    );
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${RECENTLY_VIEWED_COOKIE}=${serializeRecentlyViewed(ids)}; Path=/; Max-Age=${RECENTLY_VIEWED_MAX_AGE}; SameSite=Lax${secure}`;
  }, [productId]);

  return null;
}

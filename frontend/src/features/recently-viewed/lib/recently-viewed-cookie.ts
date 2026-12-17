/**
 * "Recently viewed" lives only in this cookie on the visitor's device: product ids, the last viewed
 * first. No account, no database. Read on the server (the block below the PDP), written in the
 * browser (`RecordProductView`). Listed in the cookie banner ("necessary") and the privacy policy.
 */
export const RECENTLY_VIEWED_COOKIE = 'recently_viewed';

/** Ids kept: a row of four plus room for the ones a page leaves out (~0.5 KB). */
export const RECENTLY_VIEWED_MAX = 12;

/** 90 days, refreshed by every product page. */
export const RECENTLY_VIEWED_MAX_AGE = 60 * 60 * 24 * 90;

// "." joins the ids: commas are not allowed in a cookie value (RFC 6265)
const SEPARATOR = '.';
const PRODUCT_ID = /^[0-9a-f-]{36}$/i;

/** Cookie value → ids; anything malformed is dropped, so a tampered cookie reads as fewer ids. */
export function parseRecentlyViewed(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return [
    ...new Set(value.split(SEPARATOR).filter(id => PRODUCT_ID.test(id))),
  ].slice(0, RECENTLY_VIEWED_MAX);
}

/** Puts `productId` first (once) and keeps the newest `RECENTLY_VIEWED_MAX`. */
export function addRecentlyViewed(
  ids: readonly string[],
  productId: string,
): string[] {
  return [productId, ...ids.filter(id => id !== productId)].slice(
    0,
    RECENTLY_VIEWED_MAX,
  );
}

export function serializeRecentlyViewed(ids: readonly string[]): string {
  return ids.join(SEPARATOR);
}

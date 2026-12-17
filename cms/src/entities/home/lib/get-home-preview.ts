import { HOME_FEATURED_LIMIT, type HomeFeaturedProduct } from '../model/types';

/** The block shows whole rows of four: 4 or 8 cards. */
export const HOME_ROW = 4;

const byNewest = (a: HomeFeaturedProduct, b: HomeFeaturedProduct) =>
  Date.parse(b.publishedAt ?? '') - Date.parse(a.publishedAt ?? '');

const wholeRows = <T>(items: readonly T[]) => {
  const count = Math.min(items.length, HOME_FEATURED_LIMIT);
  return items.slice(0, count - (count % HOME_ROW));
};

/**
 * What the site shows without a list of its own: visible products with the NEW badge, the newest
 * first, then the newest others, in whole rows of four (up to 8).
 */
export function getAutomaticHomeProducts(
  products: readonly HomeFeaturedProduct[],
): HomeFeaturedProduct[] {
  const visible = products
    .filter(product => product.visible)
    .toSorted(byNewest);
  return wholeRows([
    ...visible.filter(product => product.isNew),
    ...visible.filter(product => !product.isNew),
  ]);
}

/**
 * The cards the site shows for a saved list: its visible products in order, in whole rows of four;
 * fewer than 4 visible ones fall back to the automatic new products. Mirror of the storefront
 * `getFeaturedProducts` (frontend `entities/product/api/get-featured-products.ts`): keep in step.
 */
export function getHomePreview(
  products: readonly HomeFeaturedProduct[],
  ids: readonly string[],
): { cards: HomeFeaturedProduct[]; automatic: boolean } {
  const byId = new Map(products.map(product => [product.id, product]));
  const cards = wholeRows(
    ids.flatMap(id => {
      const product = byId.get(id);
      return product?.visible ? [product] : [];
    }),
  );
  return cards.length > 0
    ? { cards, automatic: false }
    : { cards: getAutomaticHomeProducts(products), automatic: true };
}

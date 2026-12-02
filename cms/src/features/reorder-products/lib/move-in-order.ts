import { arrayMove } from '@dnd-kit/sortable';

import { type AdminProductListItem } from '@/entities/product';

/** `custom` is the saved (draft) order and the only one rows can be dragged in. */
export type ProductSort = 'custom' | 'alpha' | 'newest';

export const PRODUCT_SORTS: readonly ProductSort[] = [
  'custom',
  'alpha',
  'newest',
];

// uk titles, case- and accent-insensitive; numbers compare by value (Plate 2 < 10)
const titleCollator = new Intl.Collator('uk', {
  sensitivity: 'base',
  numeric: true,
});

const titleOf = (product: AdminProductListItem) =>
  product.title ?? product.slug;

/** Product ids in `sort` order; `custom` keeps the draft order. */
export function sortProductIds(
  order: readonly string[],
  byId: ReadonlyMap<string, AdminProductListItem>,
  sort: ProductSort,
): string[] {
  if (sort === 'custom') {
    return [...order];
  }
  const items = order.flatMap(id => byId.get(id) ?? []);
  const sorted =
    sort === 'alpha'
      ? items.toSorted((a, b) => titleCollator.compare(titleOf(a), titleOf(b)))
      : // ISO dates compare as strings
        items.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  return sorted.map(item => item.id);
}

/**
 * Puts `ids` (a reordered view of some products) back into the full order: they take the
 * slots those products hold, so every other product keeps its position.
 */
export function placeInOrder(
  order: readonly string[],
  ids: readonly string[],
): string[] {
  const shown = new Set(ids);
  let next = 0;
  return order.map(id => (shown.has(id) ? (ids[next++] ?? id) : id));
}

/**
 * Moves `activeId` to the place of `overId` in the full order. With `shown` (a filtered view,
 * e.g. one category) only the shown products swap places among the slots they hold.
 */
export function moveInOrder(
  order: readonly string[],
  activeId: string,
  overId: string,
  shown?: ReadonlySet<string>,
): string[] {
  const visible = shown ? order.filter(id => shown.has(id)) : [...order];
  const from = visible.indexOf(activeId);
  const to = visible.indexOf(overId);
  if (from === -1 || to === -1 || from === to) {
    return [...order];
  }
  return placeInOrder(order, arrayMove(visible, from, to));
}

export const isSameOrder = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

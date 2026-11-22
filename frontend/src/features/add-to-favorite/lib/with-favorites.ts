/** Marks cards whose `variant.sku` is in `favoriteSkus`; returns new objects. */
export function withFavorites<
  T extends { variant: { sku: string }; isFavorite: boolean },
>(items: readonly T[], favoriteSkus: ReadonlySet<string>): T[] {
  return items.map(item => ({
    ...item,
    isFavorite: favoriteSkus.has(item.variant.sku),
  }));
}

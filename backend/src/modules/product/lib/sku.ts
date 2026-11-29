/**
 * The proposed article of a variant: `<collection>-<category>-<product>-<variant>`, e.g. `001-PL-007-02`
 * (products-design.md §4). Pure; the numbers come from counters that never go back.
 */
export function proposeSku({
  collectionPrefix,
  categoryCode,
  productNumber,
  variantNumber,
}: {
  collectionPrefix: string;
  categoryCode: string;
  productNumber: number;
  variantNumber: number;
}): string {
  return [
    collectionPrefix,
    categoryCode,
    String(productNumber).padStart(3, '0'),
    String(variantNumber).padStart(2, '0'),
  ].join('-');
}

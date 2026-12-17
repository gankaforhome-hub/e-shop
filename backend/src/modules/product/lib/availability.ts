export const PRODUCT_AVAILABILITY = [
  'in_stock',
  'pre_order',
  'out_of_stock',
] as const;
export type ProductAvailability = (typeof PRODUCT_AVAILABILITY)[number];

type StockFields = {
  isActive: boolean;
  stock: number;
  crmReserved: number;
  reserved: number;
  allowPreorder: boolean;
};

/**
 * A product's state as the storefront sees its active variants: one with stock left
 * (stock − CRM reserve − site reserve > 0) → in_stock, else one open for pre-order → pre_order,
 * else out_of_stock. Same rule as the public `available` and `pre_order` badge (ProductService).
 */
export function getAvailability(
  variants: readonly StockFields[],
): ProductAvailability {
  const active = variants.filter(v => v.isActive);
  if (active.some(v => v.stock - v.crmReserved - v.reserved > 0)) {
    return 'in_stock';
  }
  return active.some(v => v.allowPreorder) ? 'pre_order' : 'out_of_stock';
}

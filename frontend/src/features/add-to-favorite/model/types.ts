import { type CartLine } from '@/entities/cart';
import { type ProductCardDTO } from '@/entities/product';

/**
 * One saved SKU on `/account/favorites`: its card (titled with the SKU's options, linking to
 * the product page on it) and the line "Add to cart" puts in the bag (`null`: sold out).
 */
export type FavoriteItem = {
  card: ProductCardDTO;
  cartLine: Omit<CartLine, 'quantity'> | null;
};

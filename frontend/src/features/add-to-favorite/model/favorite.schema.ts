import { z } from 'zod';

/**
 * A favorite is one SKU (`variant.sku`, the CRM-owned article), never the whole product.
 * Same pattern as the API (`customer_favorites.sku`).
 */
export const favoriteSkuSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/);

/**
 * One row of `GET /user/me/favorites` (newest first). Toggled with
 * `PUT` / `DELETE /user/me/favorites/:sku` (both idempotent).
 */
export const favoriteSchema = z.object({
  sku: favoriteSkuSchema,
});

export type Favorite = z.infer<typeof favoriteSchema>;

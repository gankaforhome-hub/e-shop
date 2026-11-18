import { z } from 'zod';

/** A favorite is one SKU (`ProductVariant.id`), never the whole product. */
export const favoriteVariantIdSchema = z.string().min(1).max(64);

/**
 * One row of `GET /user/me/favorites` (newest first). Toggled with
 * `POST` / `DELETE /user/me/favorites/:skuId`, where `:skuId` is the variant id.
 */
export const favoriteSchema = z.object({
  variantId: favoriteVariantIdSchema,
});

export type Favorite = z.infer<typeof favoriteSchema>;

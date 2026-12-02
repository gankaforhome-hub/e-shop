import { z } from 'zod';

import { publicMediaSchema } from '@/shared/api/public-media';

/**
 * `CategoryResponse` of `GET /categories` (backend
 * `modules/category/category.responses.ts`), already localized by `?lang=`.
 * Only the fields the storefront reads are listed (unknown keys are dropped).
 */
export const categoryResponseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  sortOrder: z.number(),
  title: z.string(),
  description: z.string(),
  image: publicMediaSchema.nullable(),
  care: z.string().nullish(),
  metaTitle: z.string(),
  metaDescription: z.string(),
});

export const categoryListResponseSchema = z.array(categoryResponseSchema);

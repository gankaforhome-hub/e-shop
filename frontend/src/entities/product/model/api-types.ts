import { z } from 'zod';

import { publicMediaSchema } from '@/shared/api/public-media';
import { locales } from '@/shared/i18n/routing';

/*
 * `GET /products` (backend `modules/product/public-product.responses.ts`): published products with
 * the texts of every language. Parsed once here; `lib/map-api-product.ts` turns them into the
 * storefront `Product` + `ProductTranslation` rows the catalog already works with.
 */

const localizedTextSchema = z.object({
  languageCode: z.enum(locales),
  text: z.string(),
});

const attributeValueSchema = z.object({
  key: z.string(),
  valueKeys: z.array(z.string()).optional(),
  number: z.number().optional(),
  flag: z.boolean().optional(),
});

export type ApiAttributeValue = z.infer<typeof attributeValueSchema>;

const variantAttributeSchema = attributeValueSchema.extend({
  names: z.array(localizedTextSchema),
  values: z
    .array(
      z.object({
        valueKey: z.string(),
        swatch: z.string().nullable(),
        labels: z.array(localizedTextSchema),
      }),
    )
    .optional(),
});

export type ApiVariantAttribute = z.infer<typeof variantAttributeSchema>;

export const productListResponseSchema = z.array(
  z.object({
    id: z.string(),
    slug: z.string(),
    publishedAt: z.string(),
    categorySlug: z.string(),
    collectionSlug: z.string(),
    skuSequence: z.number(),
    badges: z.array(z.enum(['limited', 'most_popular', 'new', 'pre_order'])),
    translations: z.array(
      z.object({
        languageCode: z.enum(locales),
        title: z.string(),
        description: z.string(),
        characteristics: z.array(
          z.object({
            key: z.string().optional(),
            name: z.string(),
            value: z.string(),
          }),
        ),
        care: z.string().nullish(),
        metaTitle: z.string().nullable(),
        metaDescription: z.string().nullable(),
      }),
    ),
    media: z.array(
      z.object({
        image: publicMediaSchema,
        objectFit: z.enum(['cover', 'contain']),
      }),
    ),
    attributes: z.array(attributeValueSchema),
    variants: z.array(
      z.object({
        id: z.string(),
        sku: z.string(),
        price: z.number(),
        compareAtPrice: z.number().nullable(),
        available: z.number(),
        allowPreorder: z.boolean(),
        preorderUntil: z.string().nullable(),
        weightGrams: z.number().nullable(),
        attributes: z.array(variantAttributeSchema),
        mediaIds: z.array(z.string()),
      }),
    ),
    // Optional: an older API without them still parses (no pins, automatic recommendations)
    homePosition: z.number().nullish(),
    recommendedIds: z.array(z.string()).optional(),
  }),
);

export type ApiProduct = z.infer<typeof productListResponseSchema>[number];

/*
 * `GET /attributes` (backend `modules/product/attribute.responses.ts`): the attribute dictionary with
 * the texts of every language; `api/get-attribute-dictionary.ts` resolves it for one locale.
 */
export const attributeListResponseSchema = z.array(
  z.object({
    key: z.string(),
    type: z.enum(['ENUM', 'MULTI_ENUM', 'NUMBER', 'BOOLEAN']),
    level: z.enum(['PRODUCT', 'VARIANT']),
    unit: z.string().nullable(),
    isFilterable: z.boolean(),
    sortOrder: z.number(),
    names: z.array(localizedTextSchema),
    values: z.array(
      z.object({
        valueKey: z.string(),
        swatch: z.string().nullable(),
        sortOrder: z.number(),
        labels: z.array(localizedTextSchema),
      }),
    ),
    categories: z.array(z.object({ slug: z.string(), sortOrder: z.number() })),
  }),
);

export type ApiAttribute = z.infer<typeof attributeListResponseSchema>[number];

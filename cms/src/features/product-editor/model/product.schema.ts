import { z } from 'zod';

import { type Media } from '@/entities/media';
import {
  MEDIA_FITS,
  PRODUCT_BADGES,
  PRODUCT_STATUSES,
  type AdminProduct,
  type AdminVariant,
  type Attribute,
  type AttributeValue,
  type ProductLocale,
} from '@/entities/product';
import {
  isoToKyivLastDay,
  kyivDayEndToIso,
  kyivToday,
} from '@/shared/lib/kyiv-time';

//INFO Mirrors backend `CreateProductDto` / `VariantDto` (modules/product/dto/product.dto.ts). The
//INFO form keeps prices as typed UAH text and attributes as one text (or list) per key; they become
//INFO kopecks and `AttributeValueDto` only when sent. Messages are keys of `products.errors`.

export type ProductErrorKey =
  | 'required'
  | 'tooLong'
  | 'invalidSlug'
  | 'invalidPrice'
  | 'invalidNumber'
  | 'compareAtTooLow'
  | 'translationIncomplete'
  | 'publishNoImage'
  | 'requiredToPublish'
  | 'publishNoVariant'
  | 'slugTaken'
  | 'skuTaken'
  | 'variantDuplicate'
  | 'variantLocked'
  | 'noProductNumber'
  | 'noVariantNumber'
  | 'notPublishable'
  | 'cannotDelete'
  | 'mediaNotFound'
  | 'recommendationNotFound'
  | 'forbidden'
  | 'notFound'
  | 'tooManyRequests'
  | 'serverError';

/** What a publication still lacks (backend `assertPublishable`). */
export const PUBLISH_ISSUES = [
  'noUk',
  'noEn',
  'noImage',
  'noVariant',
  'categoryHidden',
  'collectionHidden',
] as const;
export type PublishIssue = (typeof PUBLISH_ISSUES)[number];

export const PRODUCT_LOCALES = [
  'uk',
  'en',
] as const satisfies readonly ProductLocale[];

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "You may also like" picked by hand: one row of the product page block (API max). */
export const PRODUCT_RECOMMENDATION_LIMIT = 4;
// Hryvnias as people type them: 1200, 1 200, 1200,50
const MONEY_PATTERN = /^\d(\s?\d){0,6}([.,]\d{1,2})?$/;
const INTEGER_PATTERN = /^\d{1,7}$/;
const NUMBER_PATTERN = /^\d{1,8}([.,]\d{1,2})?$/;

const characteristicSchema = z.object({
  /** Kept as it came (seeded rows); rows typed in the CMS have none */
  key: z.string().optional(),
  name: z.string().trim().max(80, 'tooLong'),
  value: z.string().trim().max(200, 'tooLong'),
});

const translationSchema = z.object({
  title: z.string().trim().max(150, 'tooLong'),
  description: z.string().trim().max(5000, 'tooLong'),
  characteristics: z.array(characteristicSchema).max(30),
  care: z.string().trim().max(2000, 'tooLong'),
  metaTitle: z.string().trim().max(120, 'tooLong'),
  metaDescription: z.string().trim().max(320, 'tooLong'),
});

export type ProductTranslationValues = z.output<typeof translationSchema>;

/** One text per key: a value key, a number, `'true'` / `'false'`, or a list for MULTI_ENUM; empty = not set. */
const attributesSchema = z.record(
  z.string(),
  z.union([z.string(), z.array(z.string())]),
);
export type AttributeFormValues = z.output<typeof attributesSchema>;

const variantSchema = z
  .object({
    /** `''` = a new variant */
    id: z.string(),
    /** Shown only: the API builds every SKU (`''` for a new variant) */
    sku: z.string(),
    skuLocked: z.boolean(),
    price: z
      .string()
      .trim()
      .min(1, 'required')
      .regex(MONEY_PATTERN, 'invalidPrice'),
    compareAtPrice: z
      .string()
      .trim()
      .refine(
        value => value === '' || MONEY_PATTERN.test(value),
        'invalidPrice',
      ),
    stock: z
      .string()
      .trim()
      .refine(
        value => value === '' || INTEGER_PATTERN.test(value),
        'invalidNumber',
      ),
    weightGrams: z
      .string()
      .trim()
      .refine(
        value => value === '' || INTEGER_PATTERN.test(value),
        'invalidNumber',
      ),
    isActive: z.boolean(),
    allowPreorder: z.boolean(),
    preorderUntil: z.string(),
    attributes: attributesSchema,
    mediaIds: z.array(z.string()),
  })
  .superRefine((variant, ctx) => {
    if (
      variant.compareAtPrice &&
      MONEY_PATTERN.test(variant.price) &&
      toKopecks(variant.compareAtPrice) <= toKopecks(variant.price)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['compareAtPrice'],
        message: 'compareAtTooLow',
      });
    }
  });

export type VariantFormValues = z.output<typeof variantSchema>;

// The form keeps the whole media object for the preview; only its id is sent
const mediaValue = z.custom<Media>(
  value => typeof value === 'object' && value !== null && 'id' in value,
);

const productFormObject = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'required')
    .max(100, 'tooLong')
    .regex(SLUG_PATTERN, 'invalidSlug'),
  status: z.enum(PRODUCT_STATUSES),
  categoryId: z.string().min(1, 'required'),
  collectionId: z.string().min(1, 'required'),
  badges: z.array(z.enum(PRODUCT_BADGES)).max(1),
  // Last day (Kyiv) the "new" badge shows; '' = no end
  newUntil: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  translations: z.object({ uk: translationSchema, en: translationSchema }),
  media: z.array(
    z.object({ media: mediaValue, objectFit: z.enum(MEDIA_FITS) }),
  ),
  attributes: attributesSchema,
  variants: z.array(variantSchema).max(50),
  recommendedIds: z.array(z.string()).max(PRODUCT_RECOMMENDATION_LIMIT),
  /** Sales channels, the site included */
  channelIds: z.array(z.string()).max(100),
});

/** True when the channels include the site channel (the storefront shows only those products). */
export const isOnSite = (channelIds: string[], siteChannelId?: string) =>
  !!siteChannelId && channelIds.includes(siteChannelId);

/** The form schema; `siteChannelId` = the channel with key `site`. */
export const getProductFormSchema = (siteChannelId?: string) =>
  productFormObject.superRefine(
    ({ translations, status, channelIds, media, variants }, ctx) => {
      // The API checks the same on publishing; here the form shows it at the field. A product off
      // the site needs no photo or English texts (they are for the site)
      const publishing = status === 'PUBLISHED';
      const onSite = publishing && isOnSite(channelIds, siteChannelId);
      if (publishing) {
        if (onSite && media.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['media'],
            message: 'publishNoImage',
          });
        }
        if (!variants.some(variant => variant.isActive)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['variants', 'root'],
            message: 'publishNoVariant',
          });
        }
      }
      for (const locale of PRODUCT_LOCALES) {
        const translation = translations[locale];
        // uk is always required; en is all or nothing in a draft and required to publish
        const empty = isTranslationEmpty(translation);
        if (locale !== 'uk' && empty && !onSite) {
          continue;
        }
        for (const field of ['title', 'description'] as const) {
          if (!translation[field]) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['translations', locale, field],
              message:
                locale === 'uk'
                  ? 'required'
                  : empty
                    ? 'requiredToPublish'
                    : 'translationIncomplete',
            });
          }
        }
        translation.characteristics.forEach((row, index) => {
          // A half-filled row is a mistake; an empty one is dropped when sent
          for (const field of ['name', 'value'] as const) {
            if (!row[field] && (row.name || row.value)) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['translations', locale, 'characteristics', index, field],
                message: 'required',
              });
            }
          }
        });
      }
    },
  );

export type ProductFormInput = z.input<typeof productFormObject>;
export type ProductFormValues = z.output<typeof productFormObject>;

/* ------------------------------------------------------------------ */
/* What the Server Actions accept: the `CreateProductDto` shape         */
/* ------------------------------------------------------------------ */

const attributeValueSchema = z.object({
  key: z.string().max(50),
  valueKeys: z.array(z.string().max(50)).min(1).max(50).optional(),
  number: z.number().min(0).optional(),
  flag: z.boolean().optional(),
});

export const productRequestSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN).max(100),
  status: z.enum(PRODUCT_STATUSES),
  categoryId: z.string().uuid(),
  collectionId: z.string().uuid(),
  badges: z.array(z.enum(PRODUCT_BADGES)).max(1),
  newUntil: z.string().datetime().nullable(),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(PRODUCT_LOCALES),
        title: z.string().min(1).max(150),
        description: z.string().min(1).max(5000),
        characteristics: z
          .array(
            z.object({
              key: z
                .string()
                .regex(/^[a-z][a-zA-Z0-9_]*$/)
                .max(50)
                .optional(),
              name: z.string().min(1).max(80),
              value: z.string().min(1).max(200),
            }),
          )
          .max(30),
        care: z.string().max(2000).nullable(),
        metaTitle: z.string().max(120).nullable(),
        metaDescription: z.string().max(320).nullable(),
      }),
    )
    .min(1),
  media: z
    .array(
      z.object({ mediaId: z.string().uuid(), objectFit: z.enum(MEDIA_FITS) }),
    )
    .max(30),
  attributes: z.array(attributeValueSchema).max(50),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        price: z.number().int().min(1),
        compareAtPrice: z.number().int().min(1).nullable(),
        isActive: z.boolean(),
        allowPreorder: z.boolean(),
        preorderUntil: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .nullable(),
        stock: z.number().int().min(0),
        weightGrams: z.number().int().min(1).nullable(),
        attributes: z.array(attributeValueSchema).max(50),
        mediaIds: z.array(z.string().uuid()).max(30),
      }),
    )
    .max(50),
  recommendedIds: z.array(z.string().uuid()).max(PRODUCT_RECOMMENDATION_LIMIT),
  channelIds: z.array(z.string().uuid()).max(100),
});

export type ProductRequest = z.output<typeof productRequestSchema>;

/* ------------------------------------------------------------------ */
/* Conversions                                                          */
/* ------------------------------------------------------------------ */

export const isTranslationEmpty = (translation: ProductTranslationValues) =>
  !translation.title &&
  !translation.description &&
  !translation.care &&
  !translation.metaTitle &&
  !translation.metaDescription &&
  translation.characteristics.every(row => !row.name && !row.value);

/** "1 200,50" → 120050 kopecks. */
export const toKopecks = (text: string) =>
  Math.round(
    Number.parseFloat(text.replace(/\s/g, '').replace(',', '.')) * 100,
  );

/** 120050 → "1200.5" (no grouping: the input must parse back). */
export const fromKopecks = (kopecks: number | null) =>
  kopecks === null ? '' : String(kopecks / 100);

/** The attributes of a category, in its form order. */
export const getCategoryAttributes = (
  attributes: readonly Attribute[],
  categoryId: string,
) =>
  attributes
    .flatMap(attribute => {
      const link = attribute.categories.find(c => c.categoryId === categoryId);
      return link ? [{ attribute, order: link.sortOrder }] : [];
    })
    .sort((a, b) => a.order - b.order)
    .map(({ attribute }) => attribute);

const toAttributeForm = (values: AttributeValue[]): AttributeFormValues =>
  Object.fromEntries(
    values.map(value => [
      value.key,
      value.valueKeys
        ? value.valueKeys.length > 1
          ? value.valueKeys
          : (value.valueKeys[0] ?? '')
        : value.number !== undefined
          ? String(value.number)
          : String(value.flag),
    ]),
  );

/** Form attribute texts → `AttributeValueDto[]` for the given attributes; empty ones are left out. */
export function toAttributeValues(
  values: AttributeFormValues,
  attributes: readonly Attribute[],
): AttributeValue[] {
  return attributes.flatMap((attribute): AttributeValue[] => {
    const raw = values[attribute.key];
    switch (attribute.type) {
      case 'ENUM':
      case 'MULTI_ENUM': {
        const keys = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter(
          Boolean,
        );
        return keys.length ? [{ key: attribute.key, valueKeys: keys }] : [];
      }
      case 'NUMBER': {
        const text = typeof raw === 'string' ? raw.trim() : '';
        return NUMBER_PATTERN.test(text)
          ? [
              {
                key: attribute.key,
                number: Number.parseFloat(text.replace(',', '.')),
              },
            ]
          : [];
      }
      case 'BOOLEAN':
        return raw === 'true' || raw === 'false'
          ? [{ key: attribute.key, flag: raw === 'true' }]
          : [];
    }
  });
}

const emptyTranslation: ProductTranslationValues = {
  title: '',
  description: '',
  characteristics: [],
  care: '',
  metaTitle: '',
  metaDescription: '',
};

export const newVariantValues = (): VariantFormValues => ({
  id: '',
  sku: '',
  skuLocked: false,
  price: '',
  compareAtPrice: '',
  stock: '0',
  weightGrams: '',
  isActive: true,
  allowPreorder: false,
  preorderUntil: '',
  attributes: {},
  mediaIds: [],
});

const toVariantValues = (variant: AdminVariant): VariantFormValues => ({
  id: variant.id,
  sku: variant.sku,
  skuLocked: variant.skuLocked,
  price: fromKopecks(variant.price),
  compareAtPrice: fromKopecks(variant.compareAtPrice),
  stock: String(variant.stock),
  weightGrams: variant.weightGrams === null ? '' : String(variant.weightGrams),
  isActive: variant.isActive,
  allowPreorder: variant.allowPreorder,
  preorderUntil: variant.preorderUntil ?? '',
  attributes: toAttributeForm(variant.attributes),
  mediaIds: variant.mediaIds,
});

/** How long a new product is marked "new" by default. */
export const NEW_BADGE_DAYS = 30;

/** Form values of an existing product, or of a new one (one empty variant). */
/** A new product starts in the site channel. */
export function toFormValues(
  product?: AdminProduct,
  siteChannelId?: string,
): ProductFormInput {
  const translationOf = (locale: ProductLocale): ProductTranslationValues => {
    const row = product?.translations.find(t => t.languageCode === locale);
    return row
      ? {
          title: row.title,
          description: row.description,
          characteristics: row.characteristics,
          care: row.care ?? '',
          metaTitle: row.metaTitle ?? '',
          metaDescription: row.metaDescription ?? '',
        }
      : emptyTranslation;
  };

  return {
    slug: product?.slug ?? '',
    status: product?.status ?? 'DRAFT',
    categoryId: product?.category.id ?? '',
    collectionId: product?.collection.id ?? '',
    // A new product starts as "new" for 30 days; the editor may change or drop it
    badges: product?.badges ?? ['NEW'],
    newUntil: product
      ? isoToKyivLastDay(product.newUntil)
      : kyivToday(NEW_BADGE_DAYS),
    translations: { uk: translationOf('uk'), en: translationOf('en') },
    media: product?.media ?? [],
    attributes: toAttributeForm(product?.attributes ?? []),
    variants: product
      ? product.variants.map(toVariantValues)
      : [newVariantValues()],
    recommendedIds: product?.recommendedIds ?? [],
    channelIds: product
      ? product.channels.map(channel => channel.id)
      : siteChannelId
        ? [siteChannelId]
        : [],
  };
}

/** Validated form values → the request body; attributes only of the chosen category. */
export function toProductRequest(
  values: ProductFormValues,
  attributes: readonly Attribute[],
): ProductRequest {
  const own = getCategoryAttributes(attributes, values.categoryId);
  const productLevel = own.filter(a => a.level === 'PRODUCT');
  const variantLevel = own.filter(a => a.level === 'VARIANT');
  const mediaIds = new Set(values.media.map(m => m.media.id));
  const orNull = (text: string) => text || null;

  return {
    slug: values.slug,
    status: values.status,
    categoryId: values.categoryId,
    collectionId: values.collectionId,
    badges: values.badges,
    // Only a product marked "new" keeps an end date
    newUntil: values.badges.includes('NEW')
      ? kyivDayEndToIso(values.newUntil)
      : null,
    translations: PRODUCT_LOCALES.filter(
      locale =>
        locale === 'uk' || !isTranslationEmpty(values.translations[locale]),
    ).map(languageCode => {
      const { characteristics, care, metaTitle, metaDescription, ...texts } =
        values.translations[languageCode];
      return {
        languageCode,
        ...texts,
        characteristics: characteristics.filter(row => row.name && row.value),
        care: orNull(care),
        metaTitle: orNull(metaTitle),
        metaDescription: orNull(metaDescription),
      };
    }),
    media: values.media.map(m => ({
      mediaId: m.media.id,
      objectFit: m.objectFit,
    })),
    attributes: toAttributeValues(values.attributes, productLevel),
    variants: values.variants.map(variant => ({
      ...(variant.id && { id: variant.id }),
      price: toKopecks(variant.price),
      compareAtPrice: variant.compareAtPrice
        ? toKopecks(variant.compareAtPrice)
        : null,
      isActive: variant.isActive,
      allowPreorder: variant.allowPreorder,
      preorderUntil: orNull(variant.preorderUntil),
      stock: variant.stock ? Number.parseInt(variant.stock, 10) : 0,
      weightGrams: variant.weightGrams
        ? Number.parseInt(variant.weightGrams, 10)
        : null,
      attributes: toAttributeValues(variant.attributes, variantLevel),
      // A removed gallery image leaves the variant too
      mediaIds: variant.mediaIds.filter(id => mediaIds.has(id)),
    })),
    recommendedIds: values.recommendedIds,
    channelIds: values.channelIds,
  };
}

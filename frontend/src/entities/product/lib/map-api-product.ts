import { toMedia } from '@/shared/api/public-media';

import {
  type ApiAttributeValue,
  type ApiProduct,
  type ApiVariantAttribute,
} from '../model/api-types';
import { type ProductAttributes } from '../model/attributes';
import {
  type Product,
  type ProductOption,
  type ProductOptionKey,
  type ProductOptionTranslation,
  type ProductTranslation,
  type ProductVariant,
} from '../model/types';

//INFO Attribute keys and values are data of the CMS dictionary: every value is kept as it
//INFO comes. Names, labels, units and filter groups are resolved by `getAttributeDictionary`.

/** "Low stock" below this many units (the mocks used 2 for nearly every SKU). */
const LOW_STOCK_THRESHOLD = 2;

const APPEARANCE_KEYS = [
  'color',
  'glaze',
] as const satisfies readonly ProductOptionKey[];

/** API attribute rows → `{ key: value }` (list keys, a number or a flag). */
function toAttributes(
  values: readonly ApiAttributeValue[],
  skip?: ReadonlySet<string>,
): ProductAttributes {
  const attributes: Record<string, ProductAttributes[string]> = {};
  for (const value of values) {
    if (skip?.has(value.key)) {
      continue;
    }
    const stored = value.valueKeys ?? value.number ?? value.flag;
    if (stored !== undefined) {
      attributes[value.key] = stored;
    }
  }
  return attributes;
}

const APPEARANCE_KEY_SET: ReadonlySet<string> = new Set(APPEARANCE_KEYS);

/** Colour / glaze of a variant: language-agnostic options plus their labels per locale. */
function toOptions(values: ApiVariantAttribute[]) {
  return values.flatMap(value => {
    const nameKey = APPEARANCE_KEYS.find(key => key === value.key);
    const option = value.values?.[0];
    return nameKey && option ? [{ nameKey, attribute: value, option }] : [];
  });
}

const pickText = (
  texts: { languageCode: string; text: string }[],
  lang: string,
) =>
  texts.find(t => t.languageCode === lang)?.text ??
  texts.find(t => t.languageCode === 'uk')?.text;

/**
 * One API product → the storefront core `Product` and its `ProductTranslation` rows (one per
 * locale it has texts in).
 */
export function mapApiProduct(api: ApiProduct): {
  product: Product;
  translations: ProductTranslation[];
} {
  const media = api.media.map(({ image, objectFit }) => ({
    ...toMedia(image),
    id: image.id,
    objectFit,
  }));

  const variants = api.variants.map((variant): ProductVariant => {
    const options = toOptions(variant.attributes).map(
      ({ nameKey, option }): ProductOption => ({
        nameKey,
        valueKey: option.valueKey,
        ...(option.swatch && { swatch: option.swatch }),
      }),
    );
    return {
      id: variant.id,
      sku: variant.sku,
      // The API counts kopecks; the storefront shows hryvnias
      price: { amount: variant.price / 100, currency: 'UAH' },
      ...(variant.compareAtPrice !== null && {
        compareAtPrice: {
          amount: variant.compareAtPrice / 100,
          currency: 'UAH',
        },
      }),
      stock: {
        quantity: variant.available,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
        allowBackorder: variant.allowPreorder,
      },
      // Colour / glaze are options (one card per value), the rest size-like attributes
      attributes: toAttributes(variant.attributes, APPEARANCE_KEY_SET),
      ...(options.length > 0 && { options }),
      ...(variant.mediaIds.length > 0 && { mediaIds: variant.mediaIds }),
      ...(variant.weightGrams !== null && {
        weight: { weight: variant.weightGrams, weightUnit: 'g' },
      }),
    };
  });

  // Every colour / glaze of the product once, with its labels
  const optionLabels = new Map(
    api.variants
      .flatMap(variant => toOptions(variant.attributes))
      .map(item => [`${item.nameKey}_${item.option.valueKey}`, item]),
  );

  const translations = api.translations.map((t): ProductTranslation => ({
    productId: api.id,
    languageCode: t.languageCode,
    title: t.title,
    description: t.description,
    characteristics: t.characteristics.map((row, index) => ({
      // A typed row has no key: it never hides behind an attribute
      nameKey: row.key ?? `row-${index}`,
      name: row.name,
      value: row.value,
    })),
    options: [...optionLabels.values()].map(
      ({ nameKey, attribute, option }): ProductOptionTranslation => ({
        nameKey,
        name: pickText(attribute.names, t.languageCode) ?? nameKey,
        valueKey: option.valueKey,
        value: pickText(option.labels, t.languageCode) ?? option.valueKey,
        ...(option.swatch && { swatch: option.swatch }),
      }),
    ),
    ...(t.care && { care: t.care }),
    ...((t.metaTitle || t.metaDescription) && {
      seo: {
        title: t.metaTitle ?? t.title,
        description: t.metaDescription ?? t.description,
      },
    }),
  }));

  return {
    product: {
      id: api.id,
      slug: api.slug,
      createdAt: api.publishedAt,
      badges: api.badges,
      categorySlug: api.categorySlug,
      primaryCollectionSlug: api.collectionSlug,
      featuredMediaId: media[0]?.id ?? '',
      media,
      attributes: toAttributes(api.attributes),
      variants,
      skuSequence: api.skuSequence,
      ...(typeof api.homePosition === 'number' && {
        homePosition: api.homePosition,
      }),
      ...(api.recommendedIds?.length && {
        recommendedIds: api.recommendedIds,
      }),
    },
    translations,
  };
}

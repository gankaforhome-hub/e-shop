import { cacheLife, cacheTag } from 'next/cache';

import 'server-only';

import { createTranslator } from 'next-intl';

import { backendGet } from '@/shared/api/backend';
import { failOnBuild, logBackendFallback } from '@/shared/api/backend-fallback';
import { cacheTags } from '@/shared/config/cache-tags';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { pickTranslation } from '@/shared/i18n/helpers';
import { type Locale } from '@/shared/i18n/routing';

import {
  type CatalogDict,
  type FormatAttributeUnit,
} from '../lib/attribute-labels';
import {
  type ApiAttribute,
  attributeListResponseSchema,
} from '../model/api-types';
import {
  type AttributeDictionary,
  type CatalogAttribute,
  EMPTY_ATTRIBUTE_DICTIONARY,
} from '../model/attribute-dictionary';
import { isAttributeUnit } from '../model/attributes';

/** `GET /attributes`, every locale. Strict: API failures throw (a stale entry keeps being served). */
async function loadAttributeSource(): Promise<ApiAttribute[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(cacheTags.attributes);

  const result = await backendGet('attributes');
  if (!result.ok) {
    throw new Error(`GET /attributes failed with ${result.status}`);
  }
  return attributeListResponseSchema.parse(result.data);
}

/** `loadAttributeSource` that never fails the page: with the API down, no attributes (retried within a minute). */
async function getAttributeSource(): Promise<ApiAttribute[]> {
  'use cache';
  cacheTag(cacheTags.attributes);

  try {
    const source = await loadAttributeSource();
    cacheLife('hours');
    return source;
  } catch (error) {
    failOnBuild(error);
    logBackendFallback('attributes', error);
    cacheLife('minutes');
    return [];
  }
}

const pickText = (
  texts: readonly { languageCode: Locale; text: string }[],
  lang: Locale,
) => pickTranslation(texts, lang)?.text;

/**
 * The CMS attribute dictionary for `lang` (requested locale → uk): filter
 * groups per category, names, value labels and swatches. One cached read
 * serves facets, filter labels, specifications and variant options.
 */
export async function getAttributeDictionary(
  lang: Locale,
): Promise<AttributeDictionary> {
  'use cache';
  // No cacheLife: inherits from the backend read, so an outage fallback isn't
  // pinned here for hours (AGENTS.md §11)
  cacheTag(cacheTags.attributes);

  const source = await getAttributeSource();
  if (source.length === 0) {
    return EMPTY_ATTRIBUTE_DICTIONARY;
  }

  const attributes = source.map((item): CatalogAttribute => ({
    key: item.key,
    type: item.type,
    level: item.level,
    ...(item.unit && { unit: item.unit }),
    isFilterable: item.isFilterable,
    name: pickText(item.names, lang) ?? item.key,
    values: item.values.map(value => ({
      key: value.valueKey,
      label: pickText(value.labels, lang) ?? value.valueKey,
      ...(value.swatch && { swatch: value.swatch }),
    })),
    categories: Object.fromEntries(
      item.categories.map(category => [category.slug, category.sortOrder]),
    ),
  }));

  return {
    attributes,
    names: Object.fromEntries(attributes.map(a => [a.key, a.name])),
    values: Object.fromEntries(
      attributes.map(a => [
        a.key,
        Object.fromEntries(a.values.map(v => [v.key, v.label])),
      ]),
    ),
  };
}

/**
 * Formats a number of an attribute with its unit template
 * (`common.catalog.units`, ICU plurals); an unknown unit reads "5 kg",
 * no unit just the number.
 */
export async function getUnitFormatter(
  lang: Locale,
): Promise<FormatAttributeUnit> {
  const { common } = await getDictionary(['common'], lang);
  const dict: CatalogDict = common.catalog;
  const t = createTranslator({
    locale: lang,
    messages: { units: dict.units },
    namespace: 'units',
  });
  const number = new Intl.NumberFormat(lang);
  return (value, unit) => {
    if (!unit) {
      return number.format(value);
    }
    return isAttributeUnit(unit)
      ? t(unit, { value })
      : `${number.format(value)} ${unit}`;
  };
}

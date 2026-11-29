import { type CommonDict } from '@/shared/i18n/types';

import { type CatalogFilterParam } from './catalog-query';
import { type AttributeDictionary } from '../model/attribute-dictionary';
import { type AttributeUnit, type AttributeValue } from '../model/attributes';

/** Filter groups whose heading is UI wording, not an attribute name. */
type UiFilterParam = 'collection' | 'season' | 'features';

/** Headings from the UI dictionary; the price range is a control, not a facet param. */
export type UiFilterGroup = UiFilterParam | 'price';

/**
 * UI strings the catalog takes from the `common.catalog` dictionary. Domain
 * vocabulary comes from the API: attribute names and values
 * (`getAttributeDictionary`), seasons (`getSeasons`). The type fails
 * `check-types` if a UI group heading or a unit template lacks a translation.
 */
type CompleteCatalogDict = {
  groups: Record<UiFilterGroup, string>;
  units: Record<AttributeUnit, string>;
};

export type CatalogDict = CommonDict['catalog'] & CompleteCatalogDict;

/** Formats a number with its unit (`23 см`, `4 персони`); `getUnitFormatter`. */
export type FormatAttributeUnit = (value: number, unit?: string) => string;

export const isUiFilterGroup = (
  param: CatalogFilterParam,
): param is UiFilterParam =>
  param === 'collection' || param === 'season' || param === 'features';

/** Localized `{ name, value }` of one variant attribute plus its dictionary position. */
export type DescribeVariantAttribute = (
  key: string,
  value: AttributeValue,
) => { name: string; value: string; rank: number };

/**
 * Localized label of a stored value: list labels joined, numbers with their
 * unit, flags as yes / no. Anything the dictionary lacks shows its raw key.
 */
export function formatAttributeValue(
  dictionary: AttributeDictionary,
  formatUnit: FormatAttributeUnit,
  key: string,
  value: AttributeValue,
  flags: { yes: string; no: string } = { yes: 'yes', no: 'no' },
): string {
  if (typeof value === 'boolean') {
    return value ? flags.yes : flags.no;
  }
  if (typeof value === 'number') {
    const unit = dictionary.attributes.find(a => a.key === key)?.unit;
    return formatUnit(value, unit);
  }
  const labels = dictionary.values[key];
  return value.map(item => labels?.[item] ?? item).join(', ');
}

/** Names and values from the dictionary, ordered like it. */
export function createVariantAttributeDescriber(
  dictionary: AttributeDictionary,
  formatUnit: FormatAttributeUnit,
): DescribeVariantAttribute {
  const ranks = new Map(
    dictionary.attributes.map((a, index) => [a.key, index]),
  );
  return (key, value) => ({
    name: dictionary.names[key] ?? key,
    value: formatAttributeValue(dictionary, formatUnit, key, value),
    rank: ranks.get(key) ?? ranks.size,
  });
}

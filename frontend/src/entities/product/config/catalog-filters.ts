import { type CatalogVocabulary } from '../lib/catalog-query';
import {
  type AttributeDictionary,
  type CatalogAttribute,
} from '../model/attribute-dictionary';

/** Products per catalog page (one "Load more" batch). */
export const CATALOG_PAGE_SIZE = 12;

/**
 * Groups of the catalog without a category ("All products"): the attributes
 * most categories share. A key missing from the dictionary is skipped. With a
 * category, its own attributes (CMS "category attributes", in that order) are
 * the groups.
 */
export const DEFAULT_FILTER_ATTRIBUTES: readonly string[] = [
  'material',
  'colorDecoration',
  'isDishwasherSafe',
  'isMicrowaveSafe',
];

const isFilterGroup = (attribute: CatalogAttribute) => attribute.isFilterable;

/**
 * Filterable attributes of `category` in its order (default groups without
 * one). BOOLEAN ones form the "Features" group, the rest a group each.
 */
export function getFilterAttributes(
  dictionary: AttributeDictionary,
  category: string | undefined,
): CatalogAttribute[] {
  if (!category) {
    return DEFAULT_FILTER_ATTRIBUTES.flatMap(
      key =>
        dictionary.attributes.find(
          attribute => attribute.key === key && isFilterGroup(attribute),
        ) ?? [],
    );
  }
  return dictionary.attributes
    .filter(
      attribute =>
        isFilterGroup(attribute) &&
        attribute.categories[category] !== undefined,
    )
    .toSorted(
      (a, b) => (a.categories[category] ?? 0) - (b.categories[category] ?? 0),
    );
}

/** Every filter param the dictionary defines, for the URL parser. */
export function getCatalogVocabulary(
  dictionary: AttributeDictionary,
): CatalogVocabulary {
  const filterable = dictionary.attributes.filter(isFilterGroup);
  return {
    attributes: filterable
      .filter(attribute => attribute.type !== 'BOOLEAN')
      .map(attribute => attribute.key),
    features: filterable
      .filter(attribute => attribute.type === 'BOOLEAN')
      .map(attribute => attribute.key),
  };
}

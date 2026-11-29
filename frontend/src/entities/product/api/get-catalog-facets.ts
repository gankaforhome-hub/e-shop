import { cacheTag } from 'next/cache';

import 'server-only';

import { getCollections, getSeasons } from '@/entities/collection';
import { cacheTags } from '@/shared/config/cache-tags';
import { type CategorySlug } from '@/shared/config/routes';
import { type Locale } from '@/shared/i18n/routing';
import { compareSortOrder } from '@/shared/lib/utils';

import {
  getAttributeDictionary,
  getUnitFormatter,
} from './get-attribute-dictionary';
import { getCatalogItems } from './get-products';
import { getFilterAttributes } from '../config/catalog-filters';
import {
  type CatalogFilterParam,
  type CatalogIndexEntry,
  getAttributeValues,
  hasAttributeValue,
} from '../lib/catalog-query';
import { type CatalogAttribute } from '../model/attribute-dictionary';

export type CatalogFacetOption = {
  /** URL value (attribute key, flag, collection or season slug). */
  value: string;
  /** Products in the current category/search that match this value. */
  count: number;
  /**
   * Localized label: attribute value labels, numbers with their unit,
   * features, collection titles, seasons. Absent → the raw value.
   */
  label?: string;
};

export type CatalogFacetGroup = {
  param: CatalogFilterParam;
  /** Attribute name from the dictionary; UI groups (collection, season, features) omit it. */
  label?: string;
  options: CatalogFacetOption[];
};

export type GetCatalogFacetsParams = {
  lang: Locale;
  category?: CategorySlug;
  search?: string;
  ids?: readonly string[];
};

/**
 * Panel order (top → bottom): collections · seasons & themes · the
 * category's attributes in its CMS order (material and colour lead in the
 * seed) · usage features (BOOLEAN attributes). Price is a range control of
 * the panel, bounded by the catalog index (`getPriceExtent`), not a facet group.
 */
const withProducts = (options: CatalogFacetOption[]) =>
  options.filter(option => option.count > 0);

function countBy<T>(items: readonly T[], predicate: (item: T) => boolean) {
  return items.reduce((total, item) => total + (predicate(item) ? 1 : 0), 0);
}

/**
 * Locale-aware alphabetical order for text options (materials, decorations,
 * plate types, features…). Numeric options keep their ascending order.
 */
const sortByLabel = (
  options: CatalogFacetOption[],
  compare: Intl.Collator['compare'],
) => options.toSorted((a, b) => compare(a.label ?? '', b.label ?? ''));

/**
 * Filter groups for the catalog panel, in the order documented above. Counts are catalog cards (one per colour/glaze,
 * `toCatalogItems`) in the category/search result; variant-level values
 * (diameter, volume…) count a card once if any of its SKUs has them. Empty
 * values are omitted.
 */
export async function getCatalogFacets(
  params: GetCatalogFacetsParams,
): Promise<CatalogFacetGroup[]> {
  'use cache';
  // No cacheLife: inherits from the backend reads (≤ default 15 min), so an
  // outage fallback (1 min) isn't pinned here for hours. See AGENTS.md §11.
  cacheTag(
    cacheTags.products,
    cacheTags.collections,
    cacheTags.seasons,
    cacheTags.attributes,
  );

  // Counted per card (one per colour/glaze), like the result list
  const [items, dictionary, formatUnit, seasons, allCollections] =
    await Promise.all([
      getCatalogItems(params),
      getAttributeDictionary(params.lang),
      getUnitFormatter(params.lang),
      getSeasons(params.lang),
      getCollections(params.lang),
    ]);
  // Built once: every attribute option is counted against the same shapes
  const filterables = items.map(item => item.filterable);
  const { compare } = new Intl.Collator(params.lang);

  const attributeGroup = (attribute: CatalogAttribute): CatalogFacetGroup => {
    const { key } = attribute;
    const count = (value: string) =>
      countBy(filterables, p => hasAttributeValue(p, key, value));
    if (attribute.type === 'NUMBER') {
      // Numbers are free values: the options are the ones products carry
      const numbers = new Set<number>();
      for (const p of filterables) {
        for (const owner of [p, ...p.variants]) {
          for (const value of getAttributeValues(owner.attributes, key)) {
            numbers.add(Number(value));
          }
        }
      }
      return {
        param: key,
        label: attribute.name,
        options: withProducts(
          [...numbers]
            .toSorted((a, b) => a - b)
            .map(value => ({
              value: String(value),
              count: count(String(value)),
              label: formatUnit(value, attribute.unit),
            })),
        ),
      };
    }
    return {
      param: key,
      label: attribute.name,
      options: sortByLabel(
        withProducts(
          attribute.values.map(value => ({
            value: value.key,
            count: count(value.key),
            label: value.label,
          })),
        ),
        compare,
      ),
    };
  };

  const groupAttributes = getFilterAttributes(dictionary, params.category);
  const featureGroup: CatalogFacetGroup = {
    param: 'features',
    options: sortByLabel(
      withProducts(
        groupAttributes
          .filter(attribute => attribute.type === 'BOOLEAN')
          .map(({ key, name }) => ({
            value: key,
            label: name,
            count: countBy(items, i => i.product.attributes[key] === true),
          })),
      ),
      compare,
    ),
  };

  // One pass for both groups. Seasons are aggregated from the collections in
  // the result, never from a fixed list: a collection without a season stays
  // out of the group, and a CMS season appears once a collection uses it
  const collectionCounts = new Map<string, number>();
  const seasonCounts = new Map<string, number>();
  const increment = (counts: Map<string, number>, key: string) =>
    counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const {
    product: { primaryCollection },
  } of items) {
    if (primaryCollection.slug) {
      increment(collectionCounts, primaryCollection.slug);
    }
    if (primaryCollection.season) {
      increment(seasonCounts, primaryCollection.season);
    }
  }

  // CMS priority (`sortOrder` ascending) first; equal or missing priority
  // falls back to the localized title. Unprioritized collections go last.
  const collectionGroup: CatalogFacetGroup = {
    param: 'collection',
    options: allCollections
      .filter(collection => collectionCounts.has(collection.slug))
      .toSorted((a, b) => compareSortOrder(a, b) || compare(a.title, b.title))
      .map(collection => ({
        value: collection.slug,
        label: collection.title,
        count: collectionCounts.get(collection.slug) ?? 0,
      })),
  };

  // `getSeasons` is already in `sortOrder`; slugs without a season row
  // (stale CMS references) go last under their raw slug
  const knownSeasons = new Set(seasons.map(season => season.slug));
  const seasonGroup: CatalogFacetGroup = {
    param: 'season',
    options: [
      ...seasons.flatMap(({ slug, label }) => {
        const count = seasonCounts.get(slug);
        return count ? [{ value: slug, label, count }] : [];
      }),
      ...[...seasonCounts]
        .filter(([slug]) => !knownSeasons.has(slug))
        .map(([slug, count]) => ({ value: slug, label: slug, count })),
    ],
  };

  return [
    collectionGroup,
    seasonGroup,
    ...groupAttributes
      .filter(attribute => attribute.type !== 'BOOLEAN')
      .map(attributeGroup),
    featureGroup,
  ].filter(group => group.options.length > 0);
}

/**
 * Compact filter index of the category/search result, one entry per catalog
 * card (`toCatalogItems`: attributes, collection,
 * SKU attributes + prices only). The filter panel counts its draft against it
 * client-side, so option counts and "Show N products" update instantly.
 */
export async function getCatalogIndex(
  params: GetCatalogFacetsParams,
): Promise<CatalogIndexEntry[]> {
  'use cache';
  // No cacheLife: inherits from the backend reads (≤ default 15 min), so an
  // outage fallback (1 min) isn't pinned here for hours. See AGENTS.md §11.
  cacheTag(cacheTags.products, cacheTags.collections, cacheTags.seasons);

  return (await getCatalogItems(params)).map(({ product, filterable }) => {
    const { attributes, collectionSlug, season, variants } = filterable;
    return {
      categorySlug: product.category.slug,
      attributes,
      collectionSlug,
      ...(season && { season }),
      // Only what the matcher reads, to keep the client payload small
      variants: variants.map(variant => ({
        attributes: variant.attributes,
        price: { amount: variant.price.amount },
      })),
    };
  });
}

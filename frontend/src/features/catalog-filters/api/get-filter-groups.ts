import 'server-only';

import { type CatalogFacetGroup } from '@/entities/product';
import { type CatalogDict, isUiFilterGroup } from '@/entities/product/catalog';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';

import { type FilterGroupView } from '../model/types';

/**
 * Turns facet groups into view models. Domain labels (attribute names, values
 * with units, seasons, collections) come translated from the DAL; this adds
 * only the UI wording from `common.catalog`: group headings for collection /
 * season / features.
 */
export async function getFilterGroups(
  facets: CatalogFacetGroup[],
  lang: Locale,
): Promise<FilterGroupView[]> {
  const { common } = await getDictionary(['common'], lang);

  // Typed: a missing UI heading fails check-types
  const dict: CatalogDict = common.catalog;

  return facets.map(group => ({
    param: group.param,
    // Attribute names / values arrive translated from the DAL (attribute
    // dictionary); only UI group headings are resolved here
    label:
      group.label ??
      (isUiFilterGroup(group.param) ? dict.groups[group.param] : group.param),
    options: group.options.map(option => ({
      value: option.value,
      count: option.count,
      label: option.label ?? option.value,
    })),
  }));
}

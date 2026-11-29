import 'server-only';

import { defaultLocale } from '@/shared/i18n/routing';

import { getAttributeDictionary } from './get-attribute-dictionary';
import { getCatalogVocabulary as toVocabulary } from '../config/catalog-filters';
import { type CatalogVocabulary } from '../lib/catalog-query';

/**
 * Catalog filter params of the attribute dictionary (language-agnostic), for
 * `parseCatalogQuery` on the server and in the toolbar.
 */
export async function getCatalogVocabulary(): Promise<CatalogVocabulary> {
  return toVocabulary(await getAttributeDictionary(defaultLocale));
}

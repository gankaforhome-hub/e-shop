/**
 * Client-safe catalog API (no `server-only` DAL): filter attributes, URL query
 * parsing/serialization and label resolution. Server reads live in `./index`.
 */
export { CATALOG_PAGE_SIZE } from './config/catalog-filters';
export {
  type CatalogFilterParam,
  type CatalogIndexEntry,
  type CatalogQuery,
  type CatalogVocabulary,
  countActiveFilters,
  countMatchingProducts,
  EMPTY_FILTERS,
  EMPTY_VOCABULARY,
  type FacetCounts,
  getFacetCounts,
  getFilterParams,
  getFilterValues,
  getPriceExtent,
  hasPriceBounds,
  parseCatalogQuery,
  PRICE_PARAMS,
  type PriceBounds,
  type ProductFilters,
  serializeCatalogPage,
  serializeCatalogQuery,
  setCatalogSort,
  setPriceBounds,
  toggleFilterValue,
} from './lib/catalog-query';
export { type CatalogDict, isUiFilterGroup } from './lib/attribute-labels';
export {
  parseProductSearchQuery,
  type ProductSearchQuery,
} from './lib/product-search';
export { type ProductCardDTO } from './model/product-card.dto';
export { type ProductAttributes } from './model/attributes';

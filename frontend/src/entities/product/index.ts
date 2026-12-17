export { getCatalogVocabulary } from './api/get-catalog-vocabulary';
export {
  type CatalogFacetGroup,
  type CatalogFacetOption,
  getCatalogFacets,
  getCatalogIndex,
} from './api/get-catalog-facets';
export {
  getLocalizedProducts,
  getProductBySlug,
  getProducts,
  type GetProductsParams,
  type PaginatedProductsDTO,
} from './api/get-products';
export {
  getFeaturedProducts,
  HOME_FEATURED_LIMIT,
} from './api/get-featured-products';
export {
  getRecommendedProducts,
  type GetRecommendedProductsParams,
  type RecommendationGroup,
} from './api/get-recommended-products';
export {
  type ProductSearchResult,
  searchProducts,
  type SearchProductsParams,
} from './api/search-products';
export {
  getMainVariant,
  getVariantGallery,
  isVariantPurchasable,
  mapProductToCard,
  mapProductToDefaultCard,
  resolveSelectedVariant,
} from './lib/product-mapper';
export { buildSku, type BuildSkuParams } from './lib/sku';
export { getVariantSlice } from './lib/variant-options';
export {
  type ProductAttributes,
  type ProductBaseAttributes,
  type VariantAttributes,
} from './model/attributes';
export {
  type ProductCardDTO,
  type ProductCardVariant,
} from './model/product-card.dto';
export {
  type LocalizedProduct,
  type Product,
  type ProductMedia,
  type ProductPrice,
  type ProductTranslation,
  type ProductVariant,
  type ProductVariantTranslation,
  type TProduct,
} from './model/types';
export { ProductCard } from './ui/product-card/product-card';
export { ProductCardSkeleton } from './ui/product-card/product-card-skeleton';

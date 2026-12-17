import { Suspense } from 'react';

import {
  getRecommendedProducts,
  type ProductCardDTO,
} from '@/entities/product';
import {
  getFavoriteSkus,
  withFavorites,
} from '@/features/add-to-favorite/server';
import { RecordProductView } from '@/features/recently-viewed';
import { getRecentlyViewedCards } from '@/features/recently-viewed/server';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { Container } from '@/shared/ui/container';
import { Heading } from '@/shared/ui/heading';
import { Section } from '@/shared/ui/section';
import {
  ProductGrid,
  ProductGridSkeleton,
} from '@/widgets/sections/products/grid';

/** Cards per block: one row of four from `lg`, two rows of two below. */
const BLOCK_LIMIT = 4;

// Catalog grid tracks, but four columns from `lg`
const GRID_CLASS = 'lg:grid-cols-4';

const RECOMMENDATIONS_HEADING_ID = 'product-recommendations';
const RECENTLY_VIEWED_HEADING_ID = 'product-recently-viewed';

interface ProductRecommendationsProps {
  productId: string;
  lang: Locale;
}

interface RecommendationGridProps {
  products: ProductCardDTO[];
  lang: Locale;
}

interface RecentlyViewedProps {
  /** The product being viewed: never in its own history */
  productId: string;
  lang: Locale;
  title: string;
}

interface BlockProps {
  headingId: string;
  title: string;
  children: React.ReactNode;
}

/** One titled row of cards below the PDP. */
function RecommendationBlock({ headingId, title, children }: BlockProps) {
  return (
    <Section aria-labelledby={headingId}>
      <Container className="flex flex-col gap-6 md:gap-8">
        <Heading
          id={headingId}
          headingLevel="h2"
          variant="document"
          position="center"
          className="mx-auto"
        >
          {title}
        </Heading>
        {children}
      </Container>
    </Section>
  );
}

/** Merges the visitor's favorites (cookie) into cached cards. */
async function RecommendationGrid({ products, lang }: RecommendationGridProps) {
  const favoriteIds = await getFavoriteSkus();

  return (
    <ProductGrid
      products={withFavorites(products, favoriteIds)}
      lang={lang}
      limit={0}
      priorityCount={0}
      className={GRID_CLASS}
    />
  );
}

/**
 * The visitor's recently viewed products (`recently_viewed` cookie, this device only), the last
 * viewed first, without the product being viewed. The whole history: a product may also stand in
 * "You may also like" above (like Amazon or Rozetka). Nothing on a first visit. `getFavoriteSkus` runs once per
 * request (`cache`), so the hearts here and in the block above share one API call.
 */
async function RecentlyViewedProducts({
  productId,
  lang,
  title,
}: RecentlyViewedProps) {
  const [cards, favoriteIds] = await Promise.all([
    getRecentlyViewedCards(lang, {
      excludeIds: [productId],
      limit: BLOCK_LIMIT,
    }),
    getFavoriteSkus(),
  ]);

  if (cards.length === 0) {
    return null;
  }

  return (
    <RecommendationBlock headingId={RECENTLY_VIEWED_HEADING_ID} title={title}>
      <ProductGrid
        products={withFavorites(cards, favoriteIds)}
        lang={lang}
        limit={0}
        priorityCount={0}
        className={GRID_CLASS}
      />
    </RecommendationBlock>
  );
}

/**
 * Below the PDP: "You may also like" (picked in the CMS first, then the same collection, the same
 * category, the rest) and the visitor's recently viewed products. The first list is cached and
 * prerendered with only its hearts streaming; the recently viewed block is per visitor and streams
 * on its own (no placeholder: a first visit never sees an empty frame).
 */
export async function ProductRecommendations({
  productId,
  lang,
}: ProductRecommendationsProps) {
  const [products, { product: dict }] = await Promise.all([
    getRecommendedProducts({
      productId,
      lang,
      group: 'all',
      limit: BLOCK_LIMIT,
    }),
    getDictionary(['product'], lang),
  ]);

  return (
    <>
      {products.length > 0 && (
        <RecommendationBlock
          headingId={RECOMMENDATIONS_HEADING_ID}
          title={dict.youMayAlsoLike}
        >
          {/* Only the hearts are per-visitor: the skeleton has the exact card count */}
          <Suspense
            fallback={
              <ProductGridSkeleton
                count={products.length}
                className={GRID_CLASS}
              />
            }
          >
            <RecommendationGrid products={products} lang={lang} />
          </Suspense>
        </RecommendationBlock>
      )}
      <Suspense fallback={null}>
        <RecentlyViewedProducts
          productId={productId}
          lang={lang}
          title={dict.recentlyViewed}
        />
      </Suspense>
      {/* Remembers this product for the next product page */}
      <RecordProductView productId={productId} />
    </>
  );
}

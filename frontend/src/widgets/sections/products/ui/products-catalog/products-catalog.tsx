import { getTranslations } from 'next-intl/server';

import { type CategoryDTO } from '@/entities/category';
import {
  getCatalogFacets,
  getCatalogIndex,
  getCatalogVocabulary,
  getProducts,
} from '@/entities/product';
import {
  CATALOG_PAGE_SIZE,
  parseCatalogQuery,
  serializeCatalogPage,
  serializeCatalogQuery,
} from '@/entities/product/catalog';
import {
  getFavoriteSkus,
  withFavorites,
} from '@/features/add-to-favorite/server';
import {
  type CategoryFilterGroups,
  CatalogToolbar,
} from '@/features/catalog-filters';
import { getFilterGroups } from '@/features/catalog-filters/server';
import { CatalogFeed } from '@/features/catalog-pagination';
import { isCollectionsQuery } from '@/features/product-search';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { redirect } from '@/shared/i18n/navigation';
import { type Locale } from '@/shared/i18n/routing';
import { AppLink } from '@/shared/ui/app-link';
import { Breadcrumbs } from '@/shared/ui/breadcrumbs';
import { Button } from '@/shared/ui/button';
import { ComingSoon } from '@/shared/ui/coming-soon';
import { Container } from '@/shared/ui/container';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import { ProductGrid } from '../product-grid/product-grid';
import { ProductGridSkeleton } from '../product-grid/product-grid-skeleton';

/**
 * Scroll/focus anchor right above the catalog toolbar: filter changes and
 * "Back to top" return here, so Filter, count and Sort stay visible under
 * the fixed header (`scroll-padding-top` on `<html>`). Page links scroll to
 * the page top instead (`CatalogFeed`).
 */
export const CATALOG_TOP_ID = 'catalog-top';

const CATALOG_HEADING_ID = 'catalog-heading';

/** Raw request query; validated by `parseCatalogQuery`. */
export type ProductsSearchParams = Record<
  string,
  string | string[] | undefined
>;

interface ProductsCatalogProps {
  lang: Locale;
  categories: CategoryDTO[];
  /** Request-time query; awaited inside the Suspense boundary. */
  searchParams: Promise<ProductsSearchParams>;
}

/**
 * Breadcrumb header "Home / Catalog / Category" + hidden h1, toolbar
 * (filter panel with categories, sort), paginated grid (`?page=`, 12 per
 * page) with "Load more", driven by the URL query; hearts from the customer's favorites.
 */
export async function ProductsCatalog({
  lang,
  categories,
  searchParams,
}: ProductsCatalogProps) {
  const [rawQuery, vocabulary] = await Promise.all([
    searchParams,
    getCatalogVocabulary(),
  ]);
  const query = parseCatalogQuery(rawQuery, vocabulary);
  const { category, search, sort, filters } = query;
  // "Collections" (any locale) is a request for the collections page
  if (search && isCollectionsQuery(search)) {
    redirect({ href: routes.collections, locale: lang });
  }
  const limit = CATALOG_PAGE_SIZE;

  const favoriteIds = await getFavoriteSkus();

  // The search results page (`?search=`) has no filter panel or sort: it
  // skips the facets. Otherwise the panel switches categories in its draft,
  // so it counts against every category and needs each category's groups up
  // front (all cached)
  const isSearchPage = Boolean(search);
  const scopeParams = { lang, search };
  const [{ data, meta }, index, { common }, ...scopeFacets] = await Promise.all(
    [
      getProducts({
        lang,
        limit,
        page: query.page,
        search,
        category,
        filters,
        sort,
      }),
      isSearchPage ? [] : getCatalogIndex(scopeParams),
      getDictionary(['common'], lang),
      ...(isSearchPage
        ? []
        : [
            getCatalogFacets(scopeParams),
            ...categories.map(item =>
              getCatalogFacets({ ...scopeParams, category: item.slug }),
            ),
          ]),
    ],
  );
  const [allGroups, ...categoryGroups] = await Promise.all(
    scopeFacets.map(facets => getFilterGroups(facets, lang)),
  );
  const groups: CategoryFilterGroups = {
    all: allGroups ?? [],
    byCategory: Object.fromEntries(
      categories.map((item, i) => [item.slug, categoryGroups[i] ?? []]),
    ),
  };

  const activeCategory = categories.find(item => item.slug === category);
  // No cards at all (nothing published yet, or the API is down: the DAL
  // serves `[]`): "coming soon" instead of a toolbar with 0 products and
  // a "no matches" message for filters nobody chose
  const isCatalogEmpty = !isSearchPage && index.length === 0;
  const tSearch = isSearchPage
    ? await getTranslations({ locale: lang, namespace: 'common.search' })
    : undefined;

  return (
    <>
      {/* "Home / Catalog / Category": "Catalog" clears the category (search
          and sort kept); without a category the trail ends at "Catalog" */}
      <Breadcrumbs
        items={
          activeCategory
            ? [
                {
                  label: common.navigation.main.allProducts,
                  href: routes.products({ search, sort }),
                },
              ]
            : []
        }
        lastItemTitle={
          activeCategory?.title ?? common.navigation.main.allProducts
        }
      />
      <Container>
        {/* The page's only h1 (request-dependent, so inside Suspense); the
          breadcrumb line is the visible header */}
        <Heading id={CATALOG_HEADING_ID} headingLevel="h1" visibility="hidden">
          {activeCategory?.title ?? common.navigation.main.allProducts}
        </Heading>
        {/* Lands exactly at `scroll-padding-top` (= expanded header height,
          which is the header's state after any upward scroll): flush, no gap */}
        {/* Search results page (`?search=`): the query summary and a way
          back to the whole catalog (a second row on mobile, beside it from sm) */}
        {search && tSearch && (
          <div className="flex flex-col items-start gap-1 pb-4 sm:flex-row sm:items-baseline sm:gap-4">
            <Text as="p" size="small" aria-live="polite">
              {tSearch('summary', { query: search, count: meta.total })}
            </Text>
            <Button asChild variant="link" size="small" className="px-0">
              <AppLink href={routes.products()}>
                {tSearch('backToCatalog')}
              </AppLink>
            </Button>
          </div>
        )}
        <div id={CATALOG_TOP_ID} tabIndex={-1} className="outline-none" />
        {/* While the toolbar's navigation is pending (it carries
          `data-catalog-pending`), the results dim and pulse softly: CSS
          only, no shared client state between toolbar and server grid */}
        <div className="group/catalog">
          {!isSearchPage && !isCatalogEmpty && (
            <CatalogToolbar
              scrollAnchorId={CATALOG_TOP_ID}
              vocabulary={vocabulary}
              groups={groups}
              total={meta.total}
              index={index}
              categories={categories.map(({ slug, title }) => ({
                slug,
                title,
              }))}
            />
          )}
          <div className="duration-(--dur-normal) group-has-data-catalog-pending/catalog:pointer-events-none group-has-data-catalog-pending/catalog:opacity-60 motion-safe:group-has-data-catalog-pending/catalog:animate-pulse transition-opacity">
            {data.length > 0 ? (
              <CatalogFeed
                page={meta.page}
                total={meta.total}
                pageSize={meta.limit}
                pageHrefs={Array.from({ length: meta.totalPages }, (_, index) =>
                  routes.products(serializeCatalogPage(query, index + 1)),
                )}
                queryKey={routes.products(serializeCatalogQuery(query))}
                skeleton={
                  // Size of the next batch; 0 on the last page (no "Load more")
                  <ProductGridSkeleton
                    count={Math.max(
                      0,
                      Math.min(meta.limit, meta.total - meta.page * meta.limit),
                    )}
                  />
                }
              >
                <ProductGrid
                  products={withFavorites(data, favoriteIds)}
                  limit={limit}
                  lang={lang}
                />
              </CatalogFeed>
            ) : isSearchPage ? null : isCatalogEmpty ? (
              // Same block as the empty collections page; its link goes to a
              // static page, so two empty listings never send to each other
              <ComingSoon
                title={common.catalog.emptyCatalog.title}
                description={common.catalog.emptyCatalog.description}
                action={
                  <Button asChild>
                    <AppLink href={routes.about}>
                      {common.catalog.emptyCatalog.cta}
                    </AppLink>
                  </Button>
                }
              />
            ) : (
              // Search: the summary above already says nothing was found
              <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
                <Text variant="muted" size="document">
                  {common.catalog.filters.empty}
                </Text>
                <Button asChild variant="outline" size="small">
                  <AppLink href={routes.products({ category, search, sort })}>
                    {common.catalog.filters.clearAll}
                  </AppLink>
                </Button>
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}

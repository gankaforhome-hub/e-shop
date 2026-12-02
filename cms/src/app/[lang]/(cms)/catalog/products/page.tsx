import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getAdminCategories } from '@/entities/category/server';
import { getAdminCollections } from '@/entities/collection/server';
import { parseProductListQuery } from '@/entities/product';
import { getAdminProducts, getCrmSync } from '@/entities/product/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { CrmSyncPanel } from '@/features/crm-sync';
import { routes } from '@/shared/config';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { ProductFilters, ProductsTable } from '@/widgets/products';

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('catalog.products');
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const [t, user, params] = await Promise.all([
    getTranslations(),
    getCurrentUser(),
    searchParams,
  ]);
  const query = parseProductListQuery(params);
  // Catalog staff (the API checks it again); admins pass every check
  const canEdit = canAccess(user.role, ['catalog-manager']);
  const [page, categories, collections, crmSync] = canEdit
    ? await Promise.all([
        getAdminProducts(query),
        getAdminCategories(),
        getAdminCollections(),
        // 503 without a CRM: no panel
        getCrmSync(),
      ])
    : [null, null, null, null];

  for (const result of [page, categories, collections]) {
    if (
      result &&
      !result.ok &&
      result.status !== 401 &&
      result.status !== 403
    ) {
      throw new Error(`GET /admin/products failed with ${result.status}`);
    }
  }

  return (
    <div className="flex animate-in flex-col gap-8 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('sections.catalog.products.title')}
        description={t('products.description')}
      />
      {page?.ok && categories?.ok && collections?.ok ? (
        <div className="group/products flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline">
              <AppLink href={routes.catalog.productsOrder}>
                <Icon name="drag-handle" />
                {t('products.order.open')}
              </AppLink>
            </Button>
            <Button asChild>
              <AppLink href={routes.catalog.newProduct}>
                <Icon name="add" />
                {t('products.new')}
              </AppLink>
            </Button>
          </div>
          {crmSync?.ok ? <CrmSyncPanel sync={crmSync.data} /> : null}
          <ProductFilters
            query={query}
            categories={categories.data}
            collections={collections.data}
            crmConnected={crmSync?.ok ?? false}
          />
          <ProductsTable page={page.data} query={query} />
        </div>
      ) : (
        <EmptyState
          icon="products"
          title={t('products.forbidden.title')}
          description={t('products.forbidden.description')}
        />
      )}
    </div>
  );
}

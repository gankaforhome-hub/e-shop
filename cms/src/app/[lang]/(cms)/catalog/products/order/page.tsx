import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getAdminProductOrder } from '@/entities/product/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { ProductsOrderBoard } from '@/features/reorder-products';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('products.order');
  return { title: await getPageTitle(t('title')) };
}

export default async function ProductsOrderPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  // Catalog staff (the API checks it again); admins pass every check
  const result = canAccess(user.role, ['catalog-manager'])
    ? await getAdminProductOrder()
    : null;
  throwOnApiError('GET /admin/products/order', result);

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.catalog.products}>{t('products.back')}</BackLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('products.order.title')}
        description={t('products.order.description')}
      />
      {!result?.ok ? (
        <EmptyState
          icon="products"
          title={t('products.forbidden.title')}
          description={t('products.forbidden.description')}
        />
      ) : result.data.length > 0 ? (
        <ProductsOrderBoard
          // A saved order comes back as new props: remount with a clean draft
          key={result.data.map(item => item.id).join()}
          products={result.data}
        />
      ) : (
        <EmptyState
          icon="products"
          title={t('products.empty.title')}
          description={t('products.empty.description')}
        />
      )}
    </div>
  );
}

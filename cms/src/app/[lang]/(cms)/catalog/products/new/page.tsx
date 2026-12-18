import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getAdminCategories } from '@/entities/category/server';
import { getAdminCollections } from '@/entities/collection/server';
import {
  getAdminProductOrder,
  getAttributes,
  getCrmSync,
  getSalesChannels,
} from '@/entities/product/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { getTranslationProvider } from '@/shared/api/translation';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { ProductEditor } from '@/widgets/product-editor';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('products');
  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewProductPage() {
  const [
    t,
    categories,
    collections,
    attributes,
    crm,
    translator,
    products,
    channels,
  ] = await Promise.all([
    getTranslations(),
    getAdminCategories(),
    getAdminCollections(),
    getAttributes(),
    getCrmSync(),
    getTranslationProvider(),
    getAdminProductOrder(),
    getSalesChannels(),
  ]);

  throwOnApiError(
    'GET for the product form',
    categories,
    collections,
    attributes,
    products,
    channels,
  );

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.catalog.products}>{t('products.back')}</BackLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('products.newTitle')}
        description={t('products.newDescription')}
      />
      {categories.ok &&
      collections.ok &&
      attributes.ok &&
      products.ok &&
      channels.ok ? (
        <ProductEditor
          categories={categories.data}
          collections={collections.data}
          attributes={attributes.data}
          // 503: no CRM, the stock is entered here
          crmConnected={crm.ok}
          translator={translator}
          products={products.data}
          salesChannels={channels.data}
        />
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

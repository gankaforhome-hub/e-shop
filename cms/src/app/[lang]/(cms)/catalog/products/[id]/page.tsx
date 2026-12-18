import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getAdminCategories } from '@/entities/category/server';
import { getAdminCollections } from '@/entities/collection/server';
import { getProductTitle } from '@/entities/product';
import {
  getAdminProduct,
  getAdminProductOrder,
  getAttributes,
  getSalesChannels,
} from '@/entities/product/server';
import { CrmStatus } from '@/features/product-editor';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { getTranslationProvider } from '@/shared/api/translation';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { ProductEditor } from '@/widgets/product-editor';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata({
  params,
}: EditProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const [result, t] = await Promise.all([
    getAdminProduct(id),
    getTranslations('products'),
  ]);
  return {
    title: await getPageTitle(
      result.ok
        ? t('editPageTitle', { title: getProductTitle(result.data) })
        : t('editTitle'),
    ),
  };
}

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  const { id } = await params;
  const [
    result,
    categories,
    collections,
    attributes,
    t,
    translator,
    products,
    channels,
  ] = await Promise.all([
    getAdminProduct(id),
    getAdminCategories(),
    getAdminCollections(),
    getAttributes(),
    getTranslations(),
    getTranslationProvider(),
    getAdminProductOrder(),
    getSalesChannels(),
  ]);

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (!result.ok && (result.status === 400 || result.status === 404)) {
    notFound();
  }

  const layout = pageLayout({ spacing: 'editor' });
  const backLink = (
    <BackLink href={routes.catalog.products}>{t('products.back')}</BackLink>
  );

  throwOnApiError(
    'GET for the product editor',
    result,
    categories,
    collections,
    attributes,
    products,
    channels,
  );
  if (
    !result.ok ||
    !categories.ok ||
    !collections.ok ||
    !attributes.ok ||
    !products.ok ||
    !channels.ok
  ) {
    return (
      <div className={layout}>
        {backLink}
        <EmptyState
          icon="products"
          title={t('products.forbidden.title')}
          description={t('products.forbidden.description')}
        />
      </div>
    );
  }

  const product = result.data;
  return (
    <div className={layout}>
      {backLink}
      <PageHeader
        eyebrow={t('products.editEyebrow')}
        title={getProductTitle(product)}
        description={t('products.editDescription', {
          slug: product.slug,
          number: `${product.collection.skuPrefix}-${String(product.skuSequence).padStart(3, '0')}`,
        })}
      />
      <CrmStatus productId={product.id} crm={product.crm} />
      {/* Remounts with fresh defaults when another product opens */}
      <ProductEditor
        key={product.id}
        product={product}
        categories={categories.data}
        collections={collections.data}
        attributes={attributes.data}
        crmConnected={product.crm.state !== 'off'}
        translator={translator}
        products={products.data}
        salesChannels={channels.data}
      />
    </div>
  );
}

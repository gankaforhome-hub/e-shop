import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getAdminCategories } from '@/entities/category/server';
import { getAdminCollections } from '@/entities/collection/server';
import { getProductTitle } from '@/entities/product';
import { getAdminProduct, getAttributes } from '@/entities/product/server';
import { CrmStatus } from '@/features/product-editor';
import { getTranslationProvider } from '@/shared/api/translation';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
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
  const [result, categories, collections, attributes, t, translator] =
    await Promise.all([
      getAdminProduct(id),
      getAdminCategories(),
      getAdminCollections(),
      getAttributes(),
      getTranslations(),
      getTranslationProvider(),
    ]);

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (!result.ok && (result.status === 400 || result.status === 404)) {
    notFound();
  }

  const layout =
    'flex animate-in flex-col gap-6 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none';
  const backLink = (
    <AppLink
      href={routes.catalog.products}
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
    >
      <Icon name="arrow-left" />
      {t('products.back')}
    </AppLink>
  );

  for (const other of [result, categories, collections, attributes]) {
    if (!other.ok && other.status !== 401 && other.status !== 403) {
      throw new Error(`GET for the product editor failed with ${other.status}`);
    }
  }
  if (!result.ok || !categories.ok || !collections.ok || !attributes.ok) {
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
      />
    </div>
  );
}

import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getAdminCategories } from '@/entities/category/server';
import { getAdminCollections } from '@/entities/collection/server';
import { getAttributes, getCrmSync } from '@/entities/product/server';
import { getTranslationProvider } from '@/shared/api/translation';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { ProductEditor } from '@/widgets/product-editor';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('products');
  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewProductPage() {
  const [t, categories, collections, attributes, crm, translator] =
    await Promise.all([
      getTranslations(),
      getAdminCategories(),
      getAdminCollections(),
      getAttributes(),
      getCrmSync(),
      getTranslationProvider(),
    ]);

  for (const result of [categories, collections, attributes]) {
    if (!result.ok && result.status !== 401 && result.status !== 403) {
      throw new Error(`GET for the product form failed with ${result.status}`);
    }
  }

  return (
    <div className="flex animate-in flex-col gap-6 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <AppLink
        href={routes.catalog.products}
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
      >
        <Icon name="arrow-left" />
        {t('products.back')}
      </AppLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('products.newTitle')}
        description={t('products.newDescription')}
      />
      {categories.ok && collections.ok && attributes.ok ? (
        <ProductEditor
          categories={categories.data}
          collections={collections.data}
          attributes={attributes.data}
          // 503: no CRM, the stock is entered here
          crmConnected={crm.ok}
          translator={translator}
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

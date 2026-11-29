import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getCategoryTitle } from '@/entities/category';
import { getAdminCategories } from '@/entities/category/server';
import { getAttributes } from '@/entities/product/server';
import { AttributesOrder } from '@/features/attribute-editor';
import { routes } from '@/shared/config';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { AttributesTable } from '@/widgets/attributes';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('catalog.attributes');
}

export default async function AttributesPage() {
  const [t, attributes, categories] = await Promise.all([
    getTranslations(),
    getAttributes(),
    getAdminCategories(),
  ]);

  for (const result of [attributes, categories]) {
    if (!result.ok && result.status !== 401 && result.status !== 403) {
      throw new Error(
        `GET for the attributes page failed with ${result.status}`,
      );
    }
  }

  return (
    <div className="flex animate-in flex-col gap-8 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('sections.catalog.attributes.title')}
        description={t('sections.catalog.attributes.description')}
      />
      {attributes.ok && categories.ok ? (
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex justify-end">
            <Button asChild>
              <AppLink href={routes.catalog.newAttribute}>
                <Icon name="add" />
                {t('attributes.new')}
              </AppLink>
            </Button>
          </div>
          <AttributesTable
            attributes={attributes.data}
            categoryTitles={Object.fromEntries(
              categories.data.map(category => [
                category.id,
                getCategoryTitle(category),
              ]),
            )}
          />
          <AttributesOrder attributes={attributes.data} />
        </div>
      ) : (
        <EmptyState
          icon="attributes"
          title={t('attributes.forbidden.title')}
          description={t('attributes.forbidden.description')}
        />
      )}
    </div>
  );
}

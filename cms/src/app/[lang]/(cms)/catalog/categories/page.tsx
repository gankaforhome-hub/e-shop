import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import {
  getAdminCategories,
  getExternalCategories,
} from '@/entities/category/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import {
  CategoriesList,
  ExternalCategoriesPanel,
} from '@/features/manage-categories';
import { routes } from '@/shared/config';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('catalog.categories');
}

export default async function CategoriesPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  // Catalog staff (the API checks it again); admins pass every check
  const canEdit = canAccess(user.role, ['catalog-manager']);
  const [categories, external] = canEdit
    ? await Promise.all([getAdminCategories(), getExternalCategories()])
    : [null, null];

  for (const result of [categories, external]) {
    if (
      result &&
      !result.ok &&
      result.status !== 401 &&
      result.status !== 403
    ) {
      throw new Error(`GET /admin/categories failed with ${result.status}`);
    }
  }

  return (
    <div className="flex animate-in flex-col gap-8 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('sections.catalog.categories.title')}
        description={t('categories.description')}
      />
      {categories?.ok && external?.ok ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex justify-end">
              <Button asChild>
                <AppLink href={routes.catalog.newCategory}>
                  <Icon name="add" />
                  {t('categories.new')}
                </AppLink>
              </Button>
            </div>
            {categories.data.length > 0 ? (
              <CategoriesList
                // A changed list on the server (another editor, a CRM import) remounts with fresh state
                key={categories.data
                  .map(
                    ({ id, updatedAt, external }) =>
                      `${id}:${updatedAt}:${external?.id}:${external?.missingAt}`,
                  )
                  .join()}
                categories={categories.data}
              />
            ) : (
              <EmptyState
                icon="categories"
                title={t('categories.empty.title')}
                description={t('categories.empty.description')}
              />
            )}
          </div>
          <ExternalCategoriesPanel external={external.data} />
        </div>
      ) : (
        <EmptyState
          icon="categories"
          title={t('categories.forbidden.title')}
          description={t('categories.forbidden.description')}
        />
      )}
    </div>
  );
}

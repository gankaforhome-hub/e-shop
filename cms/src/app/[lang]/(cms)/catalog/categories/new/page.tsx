import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import {
  getAdminCategories,
  getExternalCategories,
} from '@/entities/category/server';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { toSlugSiblings } from '@/shared/lib/slug';
import { BackLink } from '@/shared/ui/back-link';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { CategoryEditor } from '@/widgets/category-editor';

interface NewCategoryPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('categories');
  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewCategoryPage({
  searchParams,
}: NewCategoryPageProps) {
  const [t, external, categories, { external: externalParam }] =
    await Promise.all([
      getTranslations(),
      getExternalCategories(),
      getAdminCategories(),
      searchParams,
    ]);
  const externalCategories =
    external.ok && external.data.provider ? external.data.items : null;
  // "Create a site category" from a CRM category: only a free one is taken
  const fromExternal = externalCategories?.find(
    item => item.id === externalParam && !item.category,
  );

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.catalog.categories}>
        {t('categories.back')}
      </BackLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('categories.newTitle')}
        description={
          fromExternal
            ? t('categories.newFromDescription', { name: fromExternal.name })
            : t('categories.newDescription')
        }
      />
      <CategoryEditor
        externalCategories={externalCategories}
        // Without the list (no access) the API still refuses a taken slug
        siblings={categories.ok ? toSlugSiblings(categories.data) : []}
        {...(fromExternal && { fromExternal })}
      />
    </div>
  );
}

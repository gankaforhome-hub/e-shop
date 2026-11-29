import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getCategoryTitle } from '@/entities/category';
import {
  getAdminCategories,
  getAdminCategory,
  getExternalCategories,
} from '@/entities/category/server';
import { getAttributes } from '@/entities/product/server';
import { CategoryAttributesEditor } from '@/features/attribute-editor';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { toSlugSiblings } from '@/shared/lib/slug';
import { AppLink } from '@/shared/ui/app-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { CategoryEditor } from '@/widgets/category-editor';

interface EditCategoryPageProps {
  params: Promise<{ id: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata({
  params,
}: EditCategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const [result, t] = await Promise.all([
    getAdminCategory(id),
    getTranslations('categories'),
  ]);
  return {
    title: await getPageTitle(
      result.ok
        ? t('editPageTitle', { title: getCategoryTitle(result.data) })
        : t('editTitle'),
    ),
  };
}

export default async function EditCategoryPage({
  params,
}: EditCategoryPageProps) {
  const { id } = await params;
  const [result, external, categories, attributes, t] = await Promise.all([
    getAdminCategory(id),
    getExternalCategories(),
    getAdminCategories(),
    getAttributes(),
    getTranslations(),
  ]);

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (!result.ok && (result.status === 400 || result.status === 404)) {
    notFound();
  }

  const layout =
    'flex animate-in flex-col gap-6 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none';
  const backLink = (
    <AppLink
      href={routes.catalog.categories}
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
    >
      <Icon name="arrow-left" />
      {t('categories.back')}
    </AppLink>
  );

  if (!result.ok) {
    if (result.status !== 401 && result.status !== 403) {
      throw new Error(`GET /admin/categories/:id failed with ${result.status}`);
    }
    return (
      <div className={layout}>
        {backLink}
        <EmptyState
          icon="categories"
          title={t('categories.forbidden.title')}
          description={t('categories.forbidden.description')}
        />
      </div>
    );
  }

  return (
    <div className={layout}>
      {backLink}
      <PageHeader
        eyebrow={t('categories.editEyebrow')}
        title={getCategoryTitle(result.data)}
        description={t('categories.editDescription', {
          slug: result.data.slug,
        })}
      />
      {/* Remounts with fresh defaults when another category opens */}
      <CategoryEditor
        key={result.data.id}
        category={result.data}
        siblings={
          categories.ok ? toSlugSiblings(categories.data, result.data.id) : []
        }
        externalCategories={
          external.ok && external.data.provider ? external.data.items : null
        }
      />
      {/* Fields of the category's product form and its catalog filter groups */}
      {attributes.ok ? (
        <CategoryAttributesEditor
          categoryId={result.data.id}
          attributes={attributes.data}
        />
      ) : null}
    </div>
  );
}

import { type Metadata } from 'next';

import { getLocale, getTranslations } from 'next-intl/server';

import { getAdminCollections, getSeasons } from '@/entities/collection/server';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { toSlugSiblings } from '@/shared/lib/slug';
import { BackLink } from '@/shared/ui/back-link';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { CollectionEditor } from '@/widgets/collection-editor';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('collections');

  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewCollectionPage() {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const [seasons, collections] = await Promise.all([
    getSeasons(locale),
    getAdminCollections(),
  ]);

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.catalog.collections}>
        {t('collections.back')}
      </BackLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('collections.newTitle')}
        description={t('collections.newDescription')}
      />
      <CollectionEditor
        seasons={seasons}
        // Without the list (no access) the API still refuses a taken slug
        siblings={collections.ok ? toSlugSiblings(collections.data) : []}
      />
    </div>
  );
}

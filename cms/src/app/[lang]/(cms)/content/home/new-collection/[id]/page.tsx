import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getBannerLinkTargets } from '@/entities/banner/server';
import { getHomeNewCollection } from '@/entities/home/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { HomeNewCollectionEditor } from '@/widgets/home-new-collection-editor';

interface EditHomeNewCollectionPageProps {
  params: Promise<{ id: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home.newCollection');

  return { title: await getPageTitle(t('editTitle')) };
}

export default async function EditHomeNewCollectionPage({
  params,
}: EditHomeNewCollectionPageProps) {
  const { id } = await params;
  const [result, t] = await Promise.all([
    getHomeNewCollection(id),
    getTranslations(),
  ]);

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (!result.ok && (result.status === 400 || result.status === 404)) {
    notFound();
  }

  const layout = pageLayout({ spacing: 'editor' });
  const backLink = (
    <BackLink href={routes.content.homeNewCollection}>
      {t('home.newCollection.back')}
    </BackLink>
  );

  if (!result.ok) {
    throwOnApiError('GET /admin/home/new-collections/:id', result);
    return (
      <div className={layout}>
        {backLink}
        <EmptyState
          icon="home"
          title={t('home.forbidden.title')}
          description={t('home.forbidden.description')}
        />
      </div>
    );
  }

  const collections = await getBannerLinkTargets();

  return (
    <div className={layout}>
      {backLink}
      <PageHeader
        eyebrow={t('sections.content.homeNewCollection.title')}
        title={t('home.newCollection.editTitle')}
      />
      {/* Remounts with fresh defaults when another entry opens */}
      <HomeNewCollectionEditor
        key={result.data.id}
        entry={result.data}
        collections={collections}
      />
    </div>
  );
}

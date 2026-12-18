import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getBannerLinkTargets } from '@/entities/banner/server';
import { getHomeNewCollection } from '@/entities/home/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { HomeNewCollectionEditor } from '@/widgets/home-new-collection-editor';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('content.homeNewCollection');
}

export default async function HomeNewCollectionPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  // For content and catalog staff (the API checks it again); admins pass every check
  const canEdit = canAccess(user.role, ['content-editor', 'catalog-manager']);
  const result = canEdit ? await getHomeNewCollection() : null;

  throwOnApiError('GET /admin/home/new-collection', result);

  return (
    <div className={pageLayout()}>
      <PageHeader
        eyebrow={t('sections.content.home.title')}
        title={t('sections.content.homeNewCollection.title')}
        description={t('home.newCollection.description')}
      />
      {result?.ok ? (
        <HomeNewCollectionEditor
          // A save elsewhere remounts the form with fresh defaults
          key={result.data.updatedAt ?? 'new'}
          block={result.data}
          collections={await getBannerLinkTargets()}
        />
      ) : (
        <EmptyState
          icon="home"
          title={t('home.forbidden.title')}
          description={t('home.forbidden.description')}
        />
      )}
    </div>
  );
}

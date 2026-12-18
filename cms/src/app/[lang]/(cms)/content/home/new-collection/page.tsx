import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getHomeNewCollections } from '@/entities/home/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { NewCollectionsList } from '@/features/home-new-collection';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('content.homeNewCollection');
}

export default async function HomeNewCollectionsPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  // For content and catalog staff (the API checks it again); admins pass every check
  const canEdit = canAccess(user.role, ['content-editor', 'catalog-manager']);
  const result = canEdit ? await getHomeNewCollections() : null;

  throwOnApiError('GET /admin/home/new-collections', result);

  return (
    <div className={pageLayout()}>
      <PageHeader
        eyebrow={t('sections.content.home.title')}
        title={t('sections.content.homeNewCollection.title')}
        description={t('home.newCollection.description')}
      />
      {result?.ok ? (
        <>
          <div className="flex justify-end">
            <Button asChild>
              <AppLink href={routes.content.newHomeNewCollection}>
                <Icon name="add" />
                {t('home.newCollection.new')}
              </AppLink>
            </Button>
          </div>
          {result.data.length > 0 ? (
            <NewCollectionsList entries={result.data} />
          ) : (
            <EmptyState
              icon="collections"
              title={t('home.newCollection.empty.title')}
              description={t('home.newCollection.empty.description')}
            />
          )}
        </>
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

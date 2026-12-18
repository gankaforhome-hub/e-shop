import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getHomeFeatured } from '@/entities/home/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { HomeFeaturedEditor } from '@/features/home-featured';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('content.homeRecommended');
}

export default async function HomeRecommendedPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  // For content and catalog staff (the API checks it again); admins pass every check
  const canEdit = canAccess(user.role, ['content-editor', 'catalog-manager']);
  const result = canEdit ? await getHomeFeatured() : null;

  throwOnApiError('GET /admin/home/featured', result);

  return (
    <div className={pageLayout()}>
      <PageHeader
        eyebrow={t('sections.content.home.title')}
        title={t('sections.content.homeRecommended.title')}
        description={t('home.description')}
      />
      {result?.ok ? (
        <HomeFeaturedEditor
          // Fresh pins on the server (another editor) remount with fresh state
          key={result.data.productIds.join()}
          featured={result.data}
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

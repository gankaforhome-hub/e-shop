import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getBannerLinkTargets } from '@/entities/banner/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { BannerEditor } from '@/widgets/banner-editor';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('banners');

  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewBannerPage() {
  const [t, user] = await Promise.all([getTranslations(), getCurrentUser()]);
  const canEdit = canAccess(user.role, ['content-editor', 'catalog-manager']);
  const linkTargets = canEdit ? await getBannerLinkTargets() : [];

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.content.banners}>{t('banners.back')}</BackLink>
      <PageHeader
        eyebrow={t('nav.groups.content.label')}
        title={t('banners.newTitle')}
        description={t('banners.newDescription')}
      />
      {canEdit ? (
        <BannerEditor linkTargets={linkTargets} />
      ) : (
        <EmptyState
          icon="banners"
          title={t('banners.forbidden.title')}
          description={t('banners.forbidden.description')}
        />
      )}
    </div>
  );
}

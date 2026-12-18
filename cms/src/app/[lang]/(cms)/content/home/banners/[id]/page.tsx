import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getLocale, getTranslations } from 'next-intl/server';

import { getBannerTitle } from '@/entities/banner';
import { getAdminBanner, getBannerLinkTargets } from '@/entities/banner/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { BannerEditor } from '@/widgets/banner-editor';

interface EditBannerPageProps {
  params: Promise<{ id: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata({
  params,
}: EditBannerPageProps): Promise<Metadata> {
  const { id } = await params;
  const [result, t, locale] = await Promise.all([
    getAdminBanner(id),
    getTranslations('banners'),
    getLocale(),
  ]);

  return {
    title: await getPageTitle(
      result.ok
        ? t('editPageTitle', { title: getBannerTitle(result.data, locale) })
        : t('editTitle'),
    ),
  };
}

export default async function EditBannerPage({ params }: EditBannerPageProps) {
  const { id } = await params;
  const [result, t, locale] = await Promise.all([
    getAdminBanner(id),
    getTranslations(),
    getLocale(),
  ]);

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (!result.ok && (result.status === 400 || result.status === 404)) {
    notFound();
  }

  const layout = pageLayout({ spacing: 'editor' });
  const backLink = (
    <BackLink href={routes.content.banners}>{t('banners.back')}</BackLink>
  );

  if (!result.ok) {
    throwOnApiError('GET /admin/banners/:id', result);
    return (
      <div className={layout}>
        {backLink}
        <EmptyState
          icon="banners"
          title={t('banners.forbidden.title')}
          description={t('banners.forbidden.description')}
        />
      </div>
    );
  }

  const linkTargets = await getBannerLinkTargets();

  return (
    <div className={layout}>
      {backLink}
      <PageHeader
        eyebrow={t('banners.editEyebrow')}
        title={getBannerTitle(result.data, locale)}
        description={t(`banners.status.${result.data.status}`)}
      />
      {/* Remounts with fresh defaults when another banner opens */}
      <BannerEditor
        key={result.data.id}
        banner={result.data}
        linkTargets={linkTargets}
      />
    </div>
  );
}

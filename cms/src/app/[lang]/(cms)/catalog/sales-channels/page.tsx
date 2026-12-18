import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getSalesChannels } from '@/entities/product/server';
import { SalesChannelsTable } from '@/features/sales-channel-editor';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('catalog.salesChannels');
}

export default async function SalesChannelsPage() {
  const [t, result] = await Promise.all([
    getTranslations(),
    getSalesChannels(),
  ]);

  throwOnApiError('GET /admin/sales-channels', result);

  return (
    <div className={pageLayout()}>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('sections.catalog.salesChannels.title')}
        description={t('sections.catalog.salesChannels.description')}
      />
      {result.ok ? (
        <SalesChannelsTable channels={result.data} />
      ) : (
        <EmptyState
          icon="channels"
          title={t('salesChannels.forbidden.title')}
          description={t('salesChannels.forbidden.description')}
        />
      )}
    </div>
  );
}

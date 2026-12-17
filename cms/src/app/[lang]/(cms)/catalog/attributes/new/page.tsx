import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getAttributes } from '@/entities/product/server';
import { AttributeForm } from '@/features/attribute-editor';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';

// Behind the session like every CMS page: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('attributes');
  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewAttributePage() {
  const [t, attributes] = await Promise.all([
    getTranslations(),
    getAttributes(),
  ]);

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.catalog.attributes}>
        {t('attributes.back')}
      </BackLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('attributes.newTitle')}
        description={t('attributes.newDescription')}
      />
      {/* Without the list the key is still proposed; the API refuses a taken one */}
      <AttributeForm siblings={attributes.ok ? attributes.data : []} />
    </div>
  );
}

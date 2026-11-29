import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { AttributeForm } from '@/features/attribute-editor';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';

// Behind the session like every CMS page: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('attributes');
  return { title: await getPageTitle(t('newTitle')) };
}

export default async function NewAttributePage() {
  const t = await getTranslations();

  return (
    <div className="flex animate-in flex-col gap-6 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <AppLink
        href={routes.catalog.attributes}
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
      >
        <Icon name="arrow-left" />
        {t('attributes.back')}
      </AppLink>
      <PageHeader
        eyebrow={t('nav.groups.catalog.label')}
        title={t('attributes.newTitle')}
        description={t('attributes.newDescription')}
      />
      <AttributeForm />
    </div>
  );
}

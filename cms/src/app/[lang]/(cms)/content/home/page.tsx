import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { findNavItem } from '@/features/navigation';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { Text } from '@/shared/ui/text';

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('content.home');
}

/** The home page blocks (the sub-sections of "Home page" in the sidebar). */
export default async function HomeContentPage() {
  const t = await getTranslations('sections');
  const blocks = findNavItem('content.home')?.item.children ?? [];

  return (
    <div className={pageLayout()}>
      <PageHeader
        title={t('content.home.title')}
        description={t('content.home.description')}
      />
      <ul className="grid gap-4 md:grid-cols-2 lg:gap-5 xl:grid-cols-3">
        {blocks.map(block => (
          <li key={block.section}>
            <AppLink href={block.href} className="group block h-full">
              <Card className="h-full transition-shadow duration-(--dur-fast) group-hover:shadow-md">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand ring-1 ring-brand/10 ring-inset">
                    <Icon name={block.icon} className="size-5" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Heading headingLevel="h2" variant="card">
                      {t(`${block.section}.title`)}
                    </Heading>
                    <Text size="sm" variant="muted">
                      {t(`${block.section}.description`)}
                    </Text>
                  </div>
                </div>
              </Card>
            </AppLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

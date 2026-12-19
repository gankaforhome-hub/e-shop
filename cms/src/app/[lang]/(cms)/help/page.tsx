import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { MarkdownDocument } from '@/shared/ui/markdown';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { getGuide } from '@/widgets/guide';

// Inside the session shell: blocks like the other CMS pages instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('system.help');
}

/** The catalog guide for the staff (`cms/content/guide/catalog.md`). */
export default async function HelpPage() {
  const [t, guide] = await Promise.all([
    getTranslations(),
    getGuide('catalog'),
  ]);

  return (
    <div className={pageLayout()}>
      <PageHeader
        eyebrow={t('sections.system.help.title')}
        title={guide.title}
        description={t('sections.system.help.description')}
      />
      <MarkdownDocument>{guide.body}</MarkdownDocument>
    </div>
  );
}

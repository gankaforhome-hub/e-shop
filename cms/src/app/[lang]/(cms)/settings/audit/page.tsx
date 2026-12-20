import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { parseAuditQuery } from '@/entities/audit-entry';
import { getAuditLog } from '@/entities/audit-entry/server';
import { getTeam } from '@/entities/team-member/server';
import { getCurrentUser } from '@/entities/user/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { AuditFilters, AuditTable } from '@/widgets/audit-log';

interface AuditPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('audit');
  return { title: await getPageTitle(t('title')) };
}

/** Root only (the API checks it again): for everyone else the page does not exist. */
export default async function AuditPage({ searchParams }: AuditPageProps) {
  const [t, user, params] = await Promise.all([
    getTranslations(),
    getCurrentUser(),
    searchParams,
  ]);
  if (!user.isRoot) {
    notFound();
  }

  const query = parseAuditQuery(params);
  const [log, team] = await Promise.all([getAuditLog(query), getTeam()]);
  throwOnApiError('GET /admin/audit', log, team);

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.settings}>
        {t('sections.system.settings.title')}
      </BackLink>
      <PageHeader
        eyebrow={t('nav.groups.system.label')}
        title={t('audit.title')}
        description={t('audit.description')}
      />
      {log.ok ? (
        <div className="flex min-w-0 flex-col gap-4">
          <AuditFilters query={query} members={team.ok ? team.data : []} />
          <AuditTable page={log.data} query={query} />
        </div>
      ) : (
        <EmptyState
          icon="reports"
          title={t('audit.forbidden.title')}
          description={t('audit.forbidden.description')}
        />
      )}
    </div>
  );
}

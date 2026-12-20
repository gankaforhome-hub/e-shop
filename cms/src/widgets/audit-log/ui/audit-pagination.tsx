import { getTranslations } from 'next-intl/server';

import { type AuditListQuery, type AuditPage } from '@/entities/audit-entry';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

interface AuditPaginationProps {
  page: AuditPage;
  query: AuditListQuery;
}

/** `?page=` links that keep the filters (the URL names the actor `actor`). */
const pageHref = (
  { actorId, group, from, to }: AuditListQuery,
  page: number,
) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({
    actor: actorId,
    group,
    from,
    to,
  })) {
    if (value) {
      params.set(key, value);
    }
  }
  if (page > 1) {
    params.set('page', String(page));
  }
  const search = params.toString();
  return search ? routes.auditQuery(search) : routes.audit;
};

export async function AuditPagination({ page, query }: AuditPaginationProps) {
  const t = await getTranslations('audit.pagination');
  const pages = Math.max(1, Math.ceil(page.total / page.pageSize));
  if (pages === 1) {
    return null;
  }

  return (
    <nav
      aria-label={t('label')}
      className="flex items-center justify-between gap-4"
    >
      {page.page > 1 ? (
        <Button asChild variant="ghost">
          <AppLink href={pageHref(query, page.page - 1)}>
            {t('previous')}
          </AppLink>
        </Button>
      ) : (
        <span />
      )}
      <Text size="sm" variant="muted" className="tabular-nums">
        {t('page', { page: page.page, pages })}
      </Text>
      {page.page < pages ? (
        <Button asChild variant="ghost">
          <AppLink href={pageHref(query, page.page + 1)}>{t('next')}</AppLink>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}

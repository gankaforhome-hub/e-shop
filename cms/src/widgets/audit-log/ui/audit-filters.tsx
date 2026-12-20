import { getTranslations } from 'next-intl/server';

import { AUDIT_GROUPS, type AuditListQuery } from '@/entities/audit-entry';
import { type TeamMember } from '@/entities/team-member';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

interface AuditFiltersProps {
  query: AuditListQuery;
  /** People to pick from (the team list) */
  members: TeamMember[];
}

/** Filters as a plain GET form: the URL is the state, every submit starts at page 1. */
export async function AuditFilters({ query, members }: AuditFiltersProps) {
  const t = await getTranslations('audit');

  return (
    <form
      method="get"
      role="search"
      className="grid gap-4 rounded-xl border border-border bg-card p-4 shadow-card md:grid-cols-[repeat(2,minmax(0,1.5fr))_repeat(2,minmax(0,1fr))_auto] md:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-actor">{t('filters.actor')}</Label>
        <Select
          id="audit-actor"
          name="actor"
          defaultValue={query.actorId ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {members.map(member => (
            <option key={member.userId} value={member.userId}>
              {member.email}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-group">{t('filters.group')}</Label>
        <Select id="audit-group" name="group" defaultValue={query.group ?? ''}>
          <option value="">{t('filters.any')}</option>
          {AUDIT_GROUPS.map(group => (
            <option key={group} value={group}>
              {t(`groups.${group}`)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-from">{t('filters.from')}</Label>
        <Input
          id="audit-from"
          type="date"
          name="from"
          defaultValue={query.from ?? ''}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-to">{t('filters.to')}</Label>
        <Input
          id="audit-to"
          type="date"
          name="to"
          defaultValue={query.to ?? ''}
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit">{t('filters.submit')}</Button>
        <Button asChild variant="ghost">
          <AppLink href={routes.audit}>{t('filters.reset')}</AppLink>
        </Button>
      </div>
    </form>
  );
}

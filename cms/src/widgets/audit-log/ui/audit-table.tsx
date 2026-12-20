import { getLocale, getMessages, getTranslations } from 'next-intl/server';

import {
  type AuditEntry,
  type AuditListQuery,
  type AuditPage,
} from '@/entities/audit-entry';
import { cn } from '@/shared/lib/utils';
import { EmptyState } from '@/shared/ui/empty-state';
import { Text } from '@/shared/ui/text';

import { AuditPagination } from './audit-pagination';

interface AuditTableProps {
  page: AuditPage;
  query: AuditListQuery;
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
const cell = 'px-3 py-2.5 align-top';

//INFO meta fields that name the object, in order of preference
const TARGET_FIELDS = ['slug', 'name', 'key', 'email'] as const;

const asRecord = (meta: unknown): Record<string, unknown> | null =>
  meta && typeof meta === 'object' && !Array.isArray(meta)
    ? (meta as Record<string, unknown>) // checked above: a plain JSON object
    : null;

const toText = (value: unknown) =>
  typeof value === 'string' ? value : JSON.stringify(value);

const targetOf = ({ meta, targetId }: AuditEntry) => {
  const record = asRecord(meta);
  const named = TARGET_FIELDS.map(field => record?.[field]).find(
    value => typeof value === 'string' && value,
  );
  return typeof named === 'string' ? named : targetId;
};

export async function AuditTable({ page, query }: AuditTableProps) {
  const [t, tRoles, locale, messages] = await Promise.all([
    getTranslations('audit'),
    getTranslations('team.roles'),
    getLocale(),
    getMessages(),
  ]);
  // `<group>.<verb>` → audit.actions[group][verb with dots as "_"]; unknown codes show as they are
  const actionLabels: Record<string, Record<string, string>> = messages.audit
    .actions;
  const actionLabel = (action: string) => {
    const [group = '', ...verb] = action.split('.');
    return actionLabels[group]?.[verb.join('_')] ?? action;
  };
  const time = new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'Europe/Kyiv',
  });

  if (page.items.length === 0) {
    return (
      <EmptyState
        icon="reports"
        title={t('empty.title')}
        description={t('empty.description')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('total', { count: page.total })} · {t('ipNote')}
      </Text>
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full min-w-3xl border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              <th scope="col" className={head}>
                {t('table.time')}
              </th>
              <th scope="col" className={head}>
                {t('table.actor')}
              </th>
              <th scope="col" className={head}>
                {t('table.action')}
              </th>
              <th scope="col" className={head}>
                {t('table.target')}
              </th>
              <th scope="col" className={head}>
                {t('table.ip')}
              </th>
            </tr>
          </thead>
          <tbody>
            {page.items.map(entry => {
              const meta = asRecord(entry.meta);
              const failed = entry.action.endsWith('_failed');
              const target = targetOf(entry);
              return (
                <tr
                  key={entry.id}
                  className="border-b border-border last:border-b-0 hover:bg-accent/40"
                >
                  <td className={`${cell} whitespace-nowrap tabular-nums`}>
                    {time.format(new Date(entry.createdAt))}
                  </td>
                  <td className={cell}>
                    {entry.actor ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="break-all text-foreground-emphasis">
                          {entry.actor.email}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {tRoles(entry.actor.role)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">
                        {/* No actor: a failed sign-in with an unknown email, or a system run */}
                        {entry.actorId ??
                          (entry.action.startsWith('cms.')
                            ? t('unknown')
                            : t('system'))}
                      </span>
                    )}
                  </td>
                  <td className={cell}>
                    <div className="flex flex-col gap-1">
                      <span
                        className={cn(
                          'font-medium',
                          failed ? 'text-destructive' : 'text-foreground',
                        )}
                      >
                        {actionLabel(entry.action)}
                      </span>
                      {meta && Object.keys(meta).length > 0 ? (
                        <details className="text-xs text-muted-foreground">
                          <summary className="cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            {t('table.details')}
                          </summary>
                          <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
                            {Object.entries(meta).map(([key, value]) => (
                              <div key={key} className="contents">
                                <dt className="font-medium">{key}</dt>
                                <dd className="break-all">{toText(value)}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      ) : null}
                    </div>
                  </td>
                  <td className={`${cell} break-all text-muted-foreground`}>
                    {target ?? '—'}
                  </td>
                  <td
                    className={`${cell} whitespace-nowrap text-muted-foreground tabular-nums`}
                  >
                    {entry.ip ?? '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AuditPagination page={page} query={query} />
    </div>
  );
}

'use client';

import { useState, useTransition } from 'react';

import { useFormatter, useTranslations } from 'next-intl';

import { type CrmSyncStatus } from '@/entities/product';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import {
  pushAllToCrmAction,
  reconcileCrmAction,
} from '../api/crm-sync-actions';

//COMMENT the run log lists the first issues; the panel shows a few of them
const ISSUES_SHOWN = 5;

/**
 * Stock sync with the CRM (commerce-integration.md §6): how the last reconciliation went and
 * "Reconcile now". Rendered only when a CRM is connected.
 */
export function CrmSyncPanel({ sync }: { sync: CrmSyncStatus }) {
  const t = useTranslations('products.crm.sync');
  const format = useFormatter();
  const [notice, setNotice] = useState<
    | { kind: 'queued' | 'error' | 'pushError' }
    | { kind: 'pushed'; count: number }
    | null
  >(null);
  const [isPending, startTransition] = useTransition();
  const last = sync.runs[0];
  const date = (iso: string) =>
    format.dateTime(new Date(iso), {
      dateStyle: 'medium',
      timeStyle: 'short',
      // One zone for the server and the browser render (no hydration mismatch)
      timeZone: 'Europe/Kyiv',
    });

  const reconcile = () =>
    startTransition(async () => {
      const result = await reconcileCrmAction();
      setNotice({ kind: result.ok ? 'queued' : 'error' });
    });

  const pushAll = () =>
    startTransition(async () => {
      const result = await pushAllToCrmAction();
      setNotice(
        result.ok
          ? { kind: 'pushed', count: result.queued }
          : { kind: 'pushError' },
      );
    });

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('title')}
        </Heading>
        <Text size="sm" role="status">
          {!last
            ? t('never')
            : last.finishedAt
              ? t('last', {
                  date: date(last.finishedAt),
                  checked: last.checked,
                  changed: last.changed,
                  repriced: last.repriced,
                })
              : t('running', { date: date(last.startedAt) })}
        </Text>
        {last && last.errors.length > 0 ? (
          <div className="flex flex-col gap-0.5">
            <Text size="sm" variant="destructive">
              {t('issues', { count: last.errors.length })}
            </Text>
            <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
              {last.errors.slice(0, ISSUES_SHOWN).map(item => (
                <li key={`${item.sku}-${item.issue}`}>
                  <span className="font-mono">{item.sku}</span> —{' '}
                  {t(`issue.${item.issue}`)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <Text size="xs" variant="muted">
          {t('hint')}
        </Text>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {notice ? (
          <Text
            role={notice.kind.endsWith('rror') ? 'alert' : 'status'}
            size="sm"
            variant={notice.kind.endsWith('rror') ? 'destructive' : 'muted'}
          >
            {notice.kind === 'pushed'
              ? t('pushed', { count: notice.count })
              : t(notice.kind)}
          </Text>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          disabled={isPending}
          onClick={pushAll}
        >
          {t('pushAll')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={isPending}
          onClick={reconcile}
        >
          {t('reconcile')}
        </Button>
      </div>
    </Card>
  );
}

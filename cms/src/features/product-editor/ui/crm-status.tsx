'use client';

import { useState, useTransition } from 'react';

import { useFormatter, useTranslations } from 'next-intl';

import { type ProductCrm } from '@/entities/product';
import { useRouter } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import {
  type CrmPushResult,
  pushProductToCrmAction,
} from '../api/product-actions';

type CrmError = Extract<CrmPushResult, { ok: false }>['error'];

interface CrmStatusProps {
  productId: string;
  crm: ProductCrm;
}

/**
 * Where the product stands in the CRM (commerce-integration.md §5). Every save queues the push by
 * itself; "Send again" re-queues it after a failure. Hidden without a CRM.
 */
export function CrmStatus({ productId, crm }: CrmStatusProps) {
  const t = useTranslations('products.crm');
  const format = useFormatter();
  const router = useRouter();
  const [error, setError] = useState<CrmError | null>(null);
  const [isPending, startTransition] = useTransition();

  if (crm.state === 'off') {
    return null;
  }

  const sendAgain = () =>
    startTransition(async () => {
      setError(null);
      const result = await pushProductToCrmAction(productId);
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  const stateText =
    crm.state === 'synced' && crm.syncedAt
      ? t('states.synced', {
          date: format.dateTime(new Date(crm.syncedAt), {
            dateStyle: 'medium',
            timeStyle: 'short',
            // One zone for the server and the browser render (no hydration mismatch)
            timeZone: 'Europe/Kyiv',
          }),
        })
      : crm.state === 'synced'
        ? t('states.pending')
        : crm.state === 'gone'
          ? t('states.gone', { skus: crm.error ?? '' })
          : t(`states.${crm.state}`);
  const isProblem = crm.state === 'failed' || crm.state === 'gone';

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('title')}
        </Heading>
        <Text
          role="status"
          size="sm"
          variant={isProblem ? 'destructive' : 'default'}
        >
          {stateText}
        </Text>
        {/* A gone product's error holds its SKUs, already in the state text */}
        {crm.error && crm.state !== 'gone' ? (
          <Text size="sm" variant="destructive">
            {crm.state === 'pending' ? t('retrying') : t('error')} {crm.error}
          </Text>
        ) : null}
        {crm.externalId ? (
          <Text size="xs" variant="muted">
            {t('externalId', { id: crm.externalId })}
          </Text>
        ) : null}
        <Text size="xs" variant="muted">
          {t('hint')}
        </Text>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {error ? (
          <Text role="alert" size="sm" variant="destructive">
            {t(`errors.${error}`)}
          </Text>
        ) : null}
        {crm.state === 'pending' ? (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => router.refresh()}
          >
            {t('refresh')}
          </Button>
        ) : null}
        {crm.state !== 'pending' || crm.error ? (
          <Button
            type="button"
            variant={isProblem ? 'default' : 'ghost'}
            disabled={isPending}
            onClick={sendAgain}
          >
            {isPending
              ? t('sending')
              : crm.state === 'none'
                ? t('send')
                : t('sendAgain')}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

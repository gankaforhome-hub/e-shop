'use client';

import { useState, useTransition } from 'react';

import { useTranslations } from 'next-intl';

import {
  type CategoryImportSummary,
  type ExternalCategoryList,
} from '@/entities/category';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import {
  importCategoriesAction,
  type ManageCategoriesErrorKey,
} from '../api/manage-categories-actions';

interface ExternalCategoriesPanelProps {
  external: ExternalCategoryList;
}

/**
 * The CRM side: "Import from the CRM", the CRM categories without a site category (each can
 * become one) and the ones that disappeared from the CRM but still feed a site category.
 */
export function ExternalCategoriesPanel({
  external,
}: ExternalCategoriesPanelProps) {
  const t = useTranslations('categories.crm');
  const tErrors = useTranslations('categories.manageErrors');
  const router = useRouter();
  const [summary, setSummary] = useState<CategoryImportSummary | null>(null);
  const [error, setError] = useState<ManageCategoriesErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();

  const unlinked = external.items.filter(
    item => !item.category && !item.missingAt,
  );
  const missing = external.items.filter(
    item => item.category && item.missingAt,
  );

  const runImport = () =>
    startTransition(async () => {
      setError(null);
      setSummary(null);
      const result = await importCategoriesAction();
      if (result.ok) {
        setSummary(result.summary);
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  return (
    <Card aria-labelledby="crm-categories">
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card" id="crm-categories">
          {t('title')}
        </Heading>
        <Text size="sm" variant="muted">
          {external.provider ? t('description') : t('off')}
        </Text>
      </div>

      {external.provider ? (
        <div className="flex flex-col gap-2">
          <Button onClick={runImport} disabled={isPending} className="w-fit">
            {isPending ? t('importing') : t('import')}
          </Button>
          {summary ? (
            <Text role="status" size="sm" variant="muted">
              {t('imported', summary)}
            </Text>
          ) : null}
          {error ? (
            <Text role="alert" size="sm" variant="destructive">
              {tErrors(error)}
            </Text>
          ) : null}
        </div>
      ) : null}

      {missing.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="crm-missing">
          <Text
            id="crm-missing"
            size="sm"
            weight="medium"
            variant="destructive"
          >
            {t('missingTitle')}
          </Text>
          <ul className="flex flex-col gap-1.5 text-sm">
            {missing.map(item => (
              <li key={item.id}>
                {item.category ? (
                  <AppLink
                    href={routes.catalog.category(item.category.id)}
                    className="hover:underline"
                  >
                    {t('missingItem', {
                      name: item.name,
                      category: item.category.title ?? item.category.slug,
                    })}
                  </AppLink>
                ) : null}
              </li>
            ))}
          </ul>
          <Text size="xs" variant="muted">
            {t('missingHint')}
          </Text>
        </section>
      ) : null}

      {external.provider ? (
        <section className="flex flex-col gap-2" aria-labelledby="crm-unlinked">
          <Text id="crm-unlinked" size="sm" weight="medium">
            {t('unlinkedTitle', { count: unlinked.length })}
          </Text>
          {unlinked.length === 0 ? (
            <Text size="sm" variant="muted">
              {t('unlinkedEmpty')}
            </Text>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {unlinked.map(item => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate">{item.name}</span>
                  <Button asChild variant="link" size="inline">
                    <AppLink href={routes.catalog.newCategoryFrom(item.id)}>
                      {t('createFrom')}
                    </AppLink>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </Card>
  );
}

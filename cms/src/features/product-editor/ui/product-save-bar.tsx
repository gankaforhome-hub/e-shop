'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { type ProductActionFailure } from '../api/product-actions';

export type ProductFormFailure = Omit<
  ProductActionFailure,
  'ok' | 'fieldErrors'
>;

interface ProductSaveBarProps {
  failure: ProductFormFailure | null;
  isNew: boolean;
  isSubmitting: boolean;
  /** Submitted and the validation failed */
  invalid: boolean;
  isDirty: boolean;
  /** When the last save went through (shown until the next change) */
  savedAt: Date | null;
}

/**
 * The sticky bar at the bottom of the product form: its state (invalid / unsaved / saved at),
 * the API error with the publishing issues, and the submit button. Always in reach: a change at
 * the top is saved without scrolling the whole form.
 */
export function ProductSaveBar({
  failure,
  isNew,
  isSubmitting,
  invalid,
  isDirty,
  savedAt,
}: ProductSaveBarProps) {
  const t = useTranslations('products');
  const pageLocale = useLocale();

  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-card backdrop-blur-sm xl:col-span-2">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {failure?.formError ? (
          <div role="alert" className="flex flex-col items-end gap-1">
            <Text size="sm" variant="destructive">
              {t(`errors.${failure.formError}`, {
                detail: failure.detail ?? '',
              })}
            </Text>
            {failure.issues?.length ? (
              <ul className="list-disc pl-5 text-sm text-destructive">
                {failure.issues.map(issue => (
                  <li key={issue}>{t(`errors.publish.${issue}`)}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <Text
          role="status"
          size="sm"
          variant={invalid ? 'destructive' : 'muted'}
        >
          {isSubmitting
            ? null
            : invalid
              ? t('form.invalid')
              : isDirty
                ? t('form.unsaved')
                : savedAt
                  ? t('form.savedAt', {
                      time: savedAt.toLocaleTimeString(pageLocale, {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Europe/Kyiv',
                      }),
                    })
                  : null}
        </Text>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? t('form.saving')
            : isNew
              ? t('form.create')
              : t('form.save')}
        </Button>
      </div>
    </div>
  );
}

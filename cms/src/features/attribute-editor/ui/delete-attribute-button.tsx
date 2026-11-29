'use client';

import { useState, useTransition } from 'react';

import { useTranslations } from 'next-intl';

import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { deleteAttributeAction } from '../api/attribute-actions';
import { type AttributeErrorKey } from '../model/attribute.schema';

interface DeleteAttributeButtonProps {
  attributeKey: string;
  title: string;
  /** Stored values of products: such an attribute can't be deleted. */
  usageCount: number;
}

/** Deletes an unused attribute (its values and category links go with it), then opens the list. */
export function DeleteAttributeButton({
  attributeKey,
  title,
  usageCount,
}: DeleteAttributeButtonProps) {
  const t = useTranslations('attributes');
  const router = useRouter();
  const [error, setError] = useState<AttributeErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await deleteAttributeAction(attributeKey);
      if (result.ok) {
        router.push(routes.catalog.attributes);
      } else {
        setError(result.error);
      }
    });

  return (
    <div className="flex flex-col gap-1">
      <AlertDialog onOpenChange={open => open && setError(null)}>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghostDestructive"
            className="w-fit"
            disabled={usageCount > 0}
          >
            <Icon name="delete" />
            {t('delete.button')}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>{t('delete.title', { title })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('delete.description')}
          </AlertDialogDescription>
          {error ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${error}`)}
            </Text>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="ghost" disabled={isPending}>
                {t('dialog.cancel')}
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction
              asChild
              onClick={event => {
                event.preventDefault();
                confirm();
              }}
            >
              <Button variant="destructive" disabled={isPending}>
                {t('delete.confirm')}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {usageCount > 0 ? (
        <Text size="xs" variant="muted">
          {t('delete.inUseHint', { count: usageCount })}
        </Text>
      ) : null}
    </div>
  );
}

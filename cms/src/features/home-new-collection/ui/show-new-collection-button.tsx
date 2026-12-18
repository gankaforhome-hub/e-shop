'use client';

import { useState, useTransition } from 'react';

import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { setShownNewCollectionAction } from '../api/new-collection-actions';
import { type NewCollectionErrorKey } from '../model/new-collection.schema';

interface ShowNewCollectionButtonProps {
  id: string;
  /** The entry chosen for the site now */
  isActive: boolean;
  /** Has a collection, both photos and both subtitles */
  complete: boolean;
}

/** Puts the entry on the site (the one shown before is taken off), or takes it off. */
export function ShowNewCollectionButton({
  id,
  isActive,
  complete,
}: ShowNewCollectionButtonProps) {
  const t = useTranslations('home.newCollection');
  const [error, setError] = useState<NewCollectionErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setError(null);
      const result = await setShownNewCollectionAction(isActive ? null : id);
      if (!result.ok) {
        setError(result.error);
      }
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant={isActive ? 'outline' : 'default'}
        disabled={isPending || (!isActive && !complete)}
        onClick={toggle}
      >
        {t(isActive ? 'hide' : 'show')}
      </Button>
      {!isActive && !complete ? (
        <Text size="xs" variant="muted">
          {t('showIncomplete')}
        </Text>
      ) : null}
      {error ? (
        <Text role="alert" size="xs" variant="destructive">
          {t(`errors.${error}`)}
        </Text>
      ) : null}
    </div>
  );
}

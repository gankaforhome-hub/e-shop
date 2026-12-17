'use client';

import { useTranslations } from 'next-intl';

import { type SortableTexts } from '@/shared/ui/sortable';

/** The drag-and-drop announcements of every sortable list (`sortable.*` in the dictionaries). */
export function useSortableTexts(): SortableTexts {
  const t = useTranslations('sortable');
  return {
    instructions: t('instructions'),
    picked: title => t('picked', { title }),
    over: (title, position) => t('over', { title, position }),
    dropped: (title, position) => t('dropped', { title, position }),
    cancelled: title => t('cancelled', { title }),
  };
}

'use client';

import { useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import { type AdminSeason } from '@/entities/collection';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { cn } from '@/shared/lib/utils';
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
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import {
  DragHandle,
  SortableList,
  useSortableItem,
} from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';

import { SeasonDialog } from './season-dialog';
import {
  deleteSeasonAction,
  reorderSeasonsAction,
} from '../api/season-actions';
import { type SeasonErrorKey } from '../model/season.schema';

const labelOf = (season: AdminSeason, locale: 'uk' | 'en') =>
  season.translations.find(item => item.languageCode === locale)?.label;

const titleOf = (season: AdminSeason) => labelOf(season, 'uk') ?? season.slug;

function DeleteSeasonButton({ season }: { season: AdminSeason }) {
  const t = useTranslations('seasons');
  const router = useRouter();
  const [error, setError] = useState<SeasonErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const title = titleOf(season);

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await deleteSeasonAction(season.slug);
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  return (
    <AlertDialog onOpenChange={open => open && setError(null)}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghostDestructive"
          size="icon"
          aria-label={t('delete.button', { title })}
          // A season in use can't be deleted: say why instead of offering it
          disabled={season.collectionCount > 0}
          title={
            season.collectionCount > 0
              ? t('delete.inUseHint', { count: season.collectionCount })
              : undefined
          }
        >
          <Icon name="delete" />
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
  );
}

/** One season, draggable by its handle. */
function SeasonRow({
  season,
  onSaved,
}: {
  season: AdminSeason;
  onSaved: () => void;
}) {
  const t = useTranslations('seasons');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    season.slug,
  );
  const title = titleOf(season);
  const labelEn = labelOf(season, 'en');

  return (
    <li
      ref={itemRef}
      style={itemStyle}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <DragHandle
        handleProps={handleProps}
        label={t('list.dragHandle', { title })}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium text-foreground-emphasis">
          {title}
          {labelEn ? (
            <span className="font-normal text-muted-foreground" lang="en">
              {' · '}
              {labelEn}
            </span>
          ) : null}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span className="font-mono">{season.slug}</span>
          <span>
            {t('list.collections', { count: season.collectionCount })}
          </span>
        </span>
      </div>
      <div className="flex shrink-0 gap-1">
        <SeasonDialog
          season={season}
          onSaved={onSaved}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('edit', { title })}
            >
              <Icon name="edit" />
            </Button>
          }
        />
        <DeleteSeasonButton season={season} />
      </div>
    </li>
  );
}

/**
 * Seasons in the catalog filter order. Rows are dragged by the handle (pointer, touch or keyboard)
 * and the order is saved on drop; on a failure the list goes back to the server order. Create, edit
 * and delete happen in dialogs.
 */
export function SeasonsTable({ seasons }: { seasons: AdminSeason[] }) {
  const t = useTranslations('seasons');
  const router = useRouter();
  const refresh = () => router.refresh();
  const [items, setItems] = useState(seasons);
  // A refresh after a create, edit, delete or reorder brings new props: show them
  const [shownProps, setShownProps] = useState(seasons);
  if (seasons !== shownProps) {
    setShownProps(seasons);
    setItems(seasons);
  }
  const [error, setError] = useState<SeasonErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const sortableTexts = useSortableTexts();
  const slugs = items.map(item => item.slug);
  const nameOf = (slug: string | number) => {
    const season = items.find(item => item.slug === slug);
    return season ? titleOf(season) : String(slug);
  };
  const nextSortOrder =
    Math.max(0, ...seasons.map(season => season.sortOrder)) + 1;

  const onMove = (from: number, to: number) => {
    const next = arrayMove(items, from, to);
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderSeasonsAction(next.map(item => item.slug));
      if (!result.ok) {
        setError(result.error);
        setItems(seasons);
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <SeasonDialog
          nextSortOrder={nextSortOrder}
          onSaved={refresh}
          trigger={
            <Button>
              <Icon name="add" />
              {t('new')}
            </Button>
          }
        />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon="seasons"
          title={t('empty.title')}
          description={t('empty.description')}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Text size="sm" variant="muted">
            {t('list.hint')}
          </Text>
          {error ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${error}`)}
            </Text>
          ) : null}
          <SortableList
            ids={slugs}
            onMove={onMove}
            titleOf={nameOf}
            texts={sortableTexts}
            disabled={isPending}
          >
            <ol
              className={cn(
                'flex flex-col rounded-xl border border-border bg-card shadow-card transition-opacity duration-(--dur-normal)',
                isPending && 'opacity-60',
              )}
            >
              {items.map(season => (
                <SeasonRow
                  key={season.slug}
                  season={season}
                  onSaved={refresh}
                />
              ))}
            </ol>
          </SortableList>
        </div>
      )}
    </div>
  );
}

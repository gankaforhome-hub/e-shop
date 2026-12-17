'use client';

import { useMemo, useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import {
  type AdminCollection,
  getCollectionTitle,
  type Season,
} from '@/entities/collection';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { useLeaveWarning } from '@/shared/lib/use-leave-warning';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';
import { SortableList } from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';

import { CollectionRow, WIDE_CELL } from './collection-row';
import {
  type OrderErrorKey,
  saveCollectionOrderAction,
} from '../api/order-actions';
import {
  type BannerFilter,
  canReorder,
  type CollectionSort,
  DEFAULT_VIEW,
  isSameOrder,
  type ListView,
  matchesFilters,
  sortCollections,
  type VisibilityFilter,
} from '../lib/list-view';

interface CollectionsBoardProps {
  /** In the saved order (`sortOrder`). */
  collections: AdminCollection[];
  seasons: Season[];
}

const SORTS: readonly CollectionSort[] = ['custom', 'alpha', 'newest'];
const VISIBILITY: readonly VisibilityFilter[] = ['all', 'visible', 'hidden'];
const BANNER: readonly BannerFilter[] = ['all', 'in', 'out'];

/**
 * The collection list: drag rows to change the order (saved order, no filters), sort A–Z or
 * by newest and filter by visibility or hero just to look. A changed order is a draft until
 * "Save order"; a sorted view can be copied into the draft with "Use as order".
 */
export function CollectionsBoard({
  collections,
  seasons,
}: CollectionsBoardProps) {
  const t = useTranslations('collections.board');
  const tTable = useTranslations('collections.table');
  const router = useRouter();
  const savedOrder = useMemo(
    () => collections.map(item => item.id),
    [collections],
  );
  const [order, setOrder] = useState(savedOrder);
  const [view, setView] = useState<ListView>(DEFAULT_VIEW);
  const [error, setError] = useState<OrderErrorKey | null>(null);
  const [isSaving, startSaving] = useTransition();
  const sortableTexts = useSortableTexts();

  const isDirty = !isSameOrder(order, savedOrder);
  const draggable = canReorder(view);
  const seasonLabels = new Map(seasons.map(({ slug, label }) => [slug, label]));
  const sorted = sortCollections(collections, view.sort, order);
  const shown = sorted.filter(item => matchesFilters(item, view));
  const shownIds = shown.map(item => item.id);
  const titleOf = (id: string) => {
    const collection = collections.find(item => item.id === id);
    return collection ? getCollectionTitle(collection) : id;
  };

  // Leaving the page would drop the unsaved order: let the browser ask first
  useLeaveWarning(isDirty);

  // Indexes of the shown rows → positions in the whole order (dragging needs the saved order view)
  const onMove = (from: number, to: number) => {
    const moved = shownIds[from];
    const target = shownIds[to];
    if (moved === undefined || target === undefined) {
      return;
    }
    setOrder(current =>
      arrayMove(current, current.indexOf(moved), current.indexOf(target)),
    );
  };

  const applySortedOrder = () => {
    setOrder(sorted.map(item => item.id));
    setView(DEFAULT_VIEW);
  };

  const save = () =>
    startSaving(async () => {
      setError(null);
      const result = await saveCollectionOrderAction(order);
      if (result.ok) {
        // New props remount the board (keyed by the saved order on the page)
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  const setFilter = <Key extends keyof ListView>(
    key: Key,
    value: ListView[Key],
  ) => setView(current => ({ ...current, [key]: value }));

  const head =
    'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1.5">
          <Text as="span" size="xs" variant="muted" id="collections-sort">
            {t('sortLabel')}
          </Text>
          <Segmented aria-labelledby="collections-sort">
            {SORTS.map(sort => (
              <button
                key={sort}
                type="button"
                aria-pressed={view.sort === sort}
                onClick={() => setFilter('sort', sort)}
                className={cn(
                  segmentedItemVariants({
                    active: view.sort === sort,
                  }),
                  // After the variants, so it wins: each option is as wide as its text
                  'flex-none whitespace-nowrap',
                )}
              >
                {t(`sort.${sort}`)}
              </button>
            ))}
          </Segmented>
        </div>
        <div className="flex flex-col gap-1.5">
          <Text as="span" size="xs" variant="muted" id="collections-visibility">
            {t('visibilityLabel')}
          </Text>
          <Segmented aria-labelledby="collections-visibility">
            {VISIBILITY.map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={view.visibility === value}
                onClick={() => setFilter('visibility', value)}
                className={cn(
                  segmentedItemVariants({
                    active: view.visibility === value,
                  }),
                  // After the variants, so it wins: each option is as wide as its text
                  'flex-none whitespace-nowrap',
                )}
              >
                {t(`visibility.${value}`)}
              </button>
            ))}
          </Segmented>
        </div>
        <div className="flex flex-col gap-1.5">
          <Text as="span" size="xs" variant="muted" id="collections-banner">
            {t('bannerLabel')}
          </Text>
          <Segmented aria-labelledby="collections-banner">
            {BANNER.map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={view.banner === value}
                onClick={() => setFilter('banner', value)}
                className={cn(
                  segmentedItemVariants({
                    active: view.banner === value,
                  }),
                  // After the variants, so it wins: each option is as wide as its text
                  'flex-none whitespace-nowrap',
                )}
              >
                {t(`banner.${value}`)}
              </button>
            ))}
          </Segmented>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Text size="sm" variant="muted" role="status">
          {draggable
            ? t('hintDrag')
            : view.sort === 'custom'
              ? t('hintFiltered')
              : t('hintSorted')}
        </Text>
        {view.sort !== 'custom' &&
        view.visibility === 'all' &&
        view.banner === 'all' ? (
          <Button variant="link" size="inline" onClick={applySortedOrder}>
            {t('useAsOrder')}
          </Button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon="collections"
          title={t('noMatches.title')}
          description={t('noMatches.description')}
        />
      ) : (
        <div className="@container overflow-x-auto rounded-xl border border-border bg-card shadow-card">
          <SortableList
            ids={shownIds}
            onMove={onMove}
            titleOf={titleOf}
            texts={sortableTexts}
            disabled={!draggable}
          >
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-border">
                <tr>
                  {draggable ? (
                    <th scope="col" className={cn(head, 'w-10')}>
                      <span className="sr-only">{t('dragColumn')}</span>
                    </th>
                  ) : null}
                  <th
                    scope="col"
                    className={cn(
                      head,
                      'hidden w-10 text-right @sm:table-cell',
                    )}
                  >
                    #
                  </th>
                  <th scope="col" className={cn(head, 'w-16')}>
                    <span className="sr-only">{tTable('preview')}</span>
                  </th>
                  <th scope="col" className={head}>
                    {tTable('title')}
                  </th>
                  <th scope="col" className={cn(head, WIDE_CELL)}>
                    {tTable('sku')}
                  </th>
                  <th scope="col" className={cn(head, WIDE_CELL)}>
                    {tTable('status')}
                  </th>
                  <th scope="col" className={cn(head, WIDE_CELL)}>
                    {tTable('season')}
                  </th>
                  <th scope="col" className={cn(head, WIDE_CELL)}>
                    {tTable('banner')}
                  </th>
                  <th scope="col" className={head}>
                    <span className="sr-only">{tTable('actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((collection, index) => (
                  <CollectionRow
                    key={collection.id}
                    collection={collection}
                    position={index + 1}
                    draggable={draggable}
                    seasonLabel={
                      collection.seasonSlug
                        ? (seasonLabels.get(collection.seasonSlug) ??
                          collection.seasonSlug)
                        : undefined
                    }
                  />
                ))}
              </tbody>
            </table>
          </SortableList>
        </div>
      )}

      {isDirty ? (
        <div
          role="region"
          aria-label={t('saveBarLabel')}
          className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-lg"
        >
          <Text size="sm" weight="medium">
            {t('unsaved')}
          </Text>
          <div className="flex flex-wrap items-center gap-2">
            {error ? (
              <Text role="alert" size="sm" variant="destructive">
                {t(`errors.${error}`)}
              </Text>
            ) : null}
            <Button
              variant="ghost"
              disabled={isSaving}
              onClick={() => {
                setOrder(savedOrder);
                setError(null);
              }}
            >
              {t('discard')}
            </Button>
            <Button disabled={isSaving} onClick={save}>
              {isSaving ? t('saving') : t('save')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

'use client';

import { useTranslations } from 'next-intl';

import {
  type AdminCollection,
  getCollectionTitle,
  getCoverThumbnail,
} from '@/entities/collection';
import { routes } from '@/shared/config';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { DragHandle, useSortableItem } from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

interface CollectionRowProps {
  collection: AdminCollection;
  /** 1-based place in the shown list. */
  position: number;
  seasonLabel?: string;
  draggable: boolean;
}

export const ROW_CELL = 'px-3 py-2.5 align-middle';
/** Detail columns show only when the list's container is wide enough; below it they move under the title. */
export const WIDE_CELL = 'hidden @3xl:table-cell';

/** One collection in the list; draggable by its handle in the saved order. */
export function CollectionRow({
  collection,
  position,
  seasonLabel,
  draggable,
}: CollectionRowProps) {
  const t = useTranslations('collections');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    collection.id,
    !draggable,
  );
  const thumbnail = getCoverThumbnail(collection);
  const title = getCollectionTitle(collection);
  const status = collection.isActive ? t('table.active') : t('table.hidden');
  const banners =
    collection.bannerCount > 0
      ? t('table.inBanners', { count: collection.bannerCount })
      : null;

  return (
    <tr
      ref={itemRef}
      style={itemStyle}
      className={cn(
        'border-b border-border bg-card last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      {draggable ? (
        <td className={cn(ROW_CELL, 'w-10 pr-0')}>
          <DragHandle
            handleProps={handleProps}
            label={t('board.dragHandle', { title })}
          />
        </td>
      ) : null}
      <td
        className={cn(
          ROW_CELL,
          'hidden w-10 text-right text-xs text-muted-foreground tabular-nums @sm:table-cell',
        )}
      >
        {position}
      </td>
      <td className={cn(ROW_CELL, 'w-16')}>
        <Thumbnail
          src={thumbnail?.publicUrl}
          objectPosition={collection.coverImage?.objectPosition}
        />
      </td>
      <td className={ROW_CELL}>
        <div className="flex flex-col gap-0.5">
          <AppLink
            href={routes.catalog.collection(collection.id)}
            className="font-medium text-foreground-emphasis hover:text-brand focus-visible:text-brand"
          >
            {title}
          </AppLink>
          <Text as="span" size="xs" variant="muted" className="font-mono">
            {collection.slug}
          </Text>
          <Text
            as="span"
            size="xs"
            variant="muted"
            className="flex flex-wrap gap-x-3 @3xl:hidden"
          >
            <span>{status}</span>
            {seasonLabel ? <span>{seasonLabel}</span> : null}
            {banners ? <span>{banners}</span> : null}
          </Text>
        </div>
      </td>
      <td className={cn(ROW_CELL, WIDE_CELL, 'font-mono text-xs tabular-nums')}>
        {collection.skuPrefix}
      </td>
      <td className={cn(ROW_CELL, WIDE_CELL)}>
        <Text
          as="span"
          size="xs"
          weight="medium"
          variant={collection.isActive ? 'default' : 'muted'}
        >
          {status}
        </Text>
      </td>
      <td className={cn(ROW_CELL, WIDE_CELL)}>{seasonLabel ?? '—'}</td>
      <td className={cn(ROW_CELL, WIDE_CELL)}>{banners ?? '—'}</td>
      <td className={cn(ROW_CELL, 'text-right')}>
        <Button asChild variant="ghost">
          <AppLink
            href={routes.catalog.collection(collection.id)}
            aria-label={t('board.editAria', { title })}
          >
            <Icon name="edit" />
            <span className="sr-only @3xl:not-sr-only">{t('board.edit')}</span>
          </AppLink>
        </Button>
      </td>
    </tr>
  );
}

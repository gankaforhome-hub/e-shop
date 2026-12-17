'use client';

import { useTranslations } from 'next-intl';

import {
  type AdminProductListItem,
  getMediaThumbnail,
} from '@/entities/product';
import { routes } from '@/shared/config';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { DragHandle, useSortableItem } from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

interface ProductOrderRowProps {
  product: AdminProductListItem;
  title: string;
  /** 1-based place in the whole draft order (not in a filtered or sorted view). */
  position: number;
  /** Only in the saved order; a sorted view is just a look. */
  draggable: boolean;
  /** Moves without dragging through a long list; absent when already first / last. */
  onMoveToTop?: () => void;
  onMoveToBottom?: () => void;
}

export const ROW_CELL = 'px-3 py-2.5 align-middle';
/** Detail columns show only when the list's container is wide enough; below it they move under the title. */
export const WIDE_CELL = 'hidden @3xl:table-cell';

/** One product in the order list, dragged by its handle. */
export function ProductOrderRow({
  product,
  title,
  position,
  draggable,
  onMoveToTop,
  onMoveToBottom,
}: ProductOrderRowProps) {
  const t = useTranslations('products');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    product.id,
    !draggable,
  );
  const thumbnail = getMediaThumbnail(product.image);
  const collection = product.collection.title ?? product.collection.slug;
  const category = product.category.title ?? product.category.slug;
  const status = t(`statuses.${product.status}`);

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
            label={t('order.dragHandle', { title })}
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
          objectPosition={product.image?.objectPosition}
          fallback="products"
        />
      </td>
      <td className={ROW_CELL}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <AppLink
            href={routes.catalog.product(product.id)}
            className="font-medium text-foreground-emphasis hover:text-brand focus-visible:text-brand"
          >
            {title}
          </AppLink>
          <Text
            as="span"
            size="xs"
            variant="muted"
            className="flex flex-wrap gap-x-3"
          >
            <span>{collection}</span>
            <span className="@3xl:hidden">{category}</span>
            {product.status === 'PUBLISHED' ? null : (
              <span className="@3xl:hidden">{status}</span>
            )}
          </Text>
        </div>
      </td>
      <td className={cn(ROW_CELL, WIDE_CELL)}>{category}</td>
      <td className={cn(ROW_CELL, WIDE_CELL)}>
        <Text
          as="span"
          size="xs"
          weight="medium"
          variant={product.status === 'PUBLISHED' ? 'default' : 'muted'}
        >
          {status}
        </Text>
      </td>
      <td className={cn(ROW_CELL, 'text-right whitespace-nowrap')}>
        {draggable ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('order.toTop', { title })}
              title={t('order.toTopShort')}
              disabled={!onMoveToTop}
              onClick={onMoveToTop}
            >
              <Icon name="to-top" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('order.toBottom', { title })}
              title={t('order.toBottomShort')}
              disabled={!onMoveToBottom}
              onClick={onMoveToBottom}
            >
              <Icon name="to-bottom" />
            </Button>
          </>
        ) : null}
        <Button asChild variant="outline">
          <AppLink
            href={routes.catalog.product(product.id)}
            aria-label={t('table.editAria', { title })}
          >
            <Icon name="edit" />
            <span className="sr-only @3xl:not-sr-only">{t('table.edit')}</span>
          </AppLink>
        </Button>
      </td>
    </tr>
  );
}

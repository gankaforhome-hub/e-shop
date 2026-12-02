'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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
import { Text } from '@/shared/ui/text';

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
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id, disabled: !draggable });
  const thumbnail = getMediaThumbnail(product.image);
  const collection = product.collection.title ?? product.collection.slug;
  const category = product.category.title ?? product.category.slug;
  const status = t(`statuses.${product.status}`);

  return (
    <tr
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={cn(
        'border-b border-border bg-card last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      {draggable ? (
        <td className={cn(ROW_CELL, 'w-10 pr-0')}>
          <button
            ref={setActivatorNodeRef}
            type="button"
            aria-label={t('order.dragHandle', { title })}
            className="flex size-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground-emphasis focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <Icon name="drag-handle" />
          </button>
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
        <span className="flex size-12 items-center justify-center overflow-hidden rounded-md bg-muted">
          {thumbnail ? (
            // Storage files are served as they are: the CMS has no image optimizer
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnail.publicUrl}
              alt=""
              loading="lazy"
              draggable={false}
              width={48}
              height={48}
              style={{ objectPosition: product.image?.objectPosition }}
              className="size-full object-cover"
            />
          ) : (
            <Icon name="products" className="size-5 text-muted-foreground" />
          )}
        </span>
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

'use client';

import { useEffect, useId, useMemo, useState, useTransition } from 'react';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import { type AdminProductListItem } from '@/entities/product';
import { useRouter } from '@/shared/i18n/navigation';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import { ProductOrderRow, WIDE_CELL } from './product-order-row';
import {
  type ProductOrderErrorKey,
  saveProductOrderAction,
} from '../api/order-actions';
import {
  isSameOrder,
  moveInOrder,
  placeInOrder,
  PRODUCT_SORTS,
  type ProductSort,
  sortProductIds,
} from '../lib/move-in-order';

interface ProductsOrderBoardProps {
  /** Every product in the saved order (`sortOrder`). */
  products: AdminProductListItem[];
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';

/**
 * The storefront order of products: drag rows by the handle, then "Save order". A category
 * view shows only its products; dragging there swaps them among their own places, so the
 * rest of the order stays as it is. A–Z and newest are views only (no dragging); "Use as
 * order" copies the shown view into the draft, within the category when one is chosen.
 */
export function ProductsOrderBoard({ products }: ProductsOrderBoardProps) {
  const t = useTranslations('products.order');
  const tTable = useTranslations('products.table');
  const router = useRouter();
  const savedOrder = useMemo(() => products.map(item => item.id), [products]);
  const byId = useMemo(
    () => new Map(products.map(item => [item.id, item])),
    [products],
  );
  const categories = useMemo(() => {
    const unique = new Map<string, string>();
    for (const { category } of products) {
      unique.set(category.id, category.title ?? category.slug);
    }
    return [...unique].sort(([, a], [, b]) => a.localeCompare(b));
  }, [products]);
  const [order, setOrder] = useState(savedOrder);
  const [categoryId, setCategoryId] = useState('');
  const [sort, setSort] = useState<ProductSort>('custom');
  const [error, setError] = useState<ProductOrderErrorKey | null>(null);
  const [isSaving, startSaving] = useTransition();
  // dnd-kit numbers its aria-describedby ids with a global counter, which differs between
  // the server and the client render: a stable id avoids the hydration mismatch
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const isDirty = !isSameOrder(order, savedOrder);
  const shownIds = categoryId
    ? new Set(
        products
          .filter(item => item.category.id === categoryId)
          .map(item => item.id),
      )
    : undefined;
  const shown = sortProductIds(
    order.filter(id => !shownIds || shownIds.has(id)),
    byId,
    sort,
  );
  const draggable = sort === 'custom';
  const titleOf = (id: string | number) => {
    const product = byId.get(String(id));
    return product ? (product.title ?? product.slug) : String(id);
  };
  const positionOf = (id: string | number) => order.indexOf(String(id)) + 1;

  // Leaving the page would drop the unsaved order: let the browser ask first
  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    setOrder(current =>
      moveInOrder(current, String(active.id), String(over.id), shownIds),
    );
  };

  // To the first / last place of the shown list (within the chosen category's places)
  const moveTo = (id: string, target: string | undefined) => {
    if (target && target !== id) {
      setOrder(current => moveInOrder(current, id, target, shownIds));
    }
  };

  const applySortedOrder = () => {
    setOrder(current => placeInOrder(current, shown));
    setSort('custom');
  };

  const save = () =>
    startSaving(async () => {
      setError(null);
      const result = await saveProductOrderAction(order);
      if (result.ok) {
        // New props remount the board (keyed by the saved order on the page)
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1.5">
          <Text as="span" size="xs" variant="muted" id="products-order-sort">
            {t('sortLabel')}
          </Text>
          <Segmented aria-labelledby="products-order-sort">
            {PRODUCT_SORTS.map(item => (
              <button
                key={item}
                type="button"
                aria-pressed={sort === item}
                onClick={() => setSort(item)}
                className={cn(
                  segmentedItemVariants({ active: sort === item }),
                  // After the variants, so it wins: each option is as wide as its text
                  'flex-none',
                )}
              >
                {t(`sort.${item}`)}
              </button>
            ))}
          </Segmented>
        </div>
        <div className="flex w-full flex-col gap-1.5 sm:w-72">
          <Label htmlFor="products-order-category">{t('categoryLabel')}</Label>
          <Select
            id="products-order-category"
            value={categoryId}
            onChange={event => setCategoryId(event.target.value)}
          >
            <option value="">{t('allCategories')}</option>
            {categories.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <Text size="sm" variant="muted">
            {t('count', { count: shown.length })}
          </Text>
          {/* Also here, not only in the bar under the list: the first thing seen after a change */}
          <Button disabled={!isDirty || isSaving} onClick={save}>
            {isSaving ? t('saving') : t('save')}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Text size="sm" variant="muted" role="status">
          {!draggable
            ? t('hintSorted')
            : categoryId
              ? t('hintCategory')
              : t('hintDrag')}
        </Text>
        {draggable ? null : (
          <Button variant="link" size="inline" onClick={applySortedOrder}>
            {t('useAsOrder')}
          </Button>
        )}
      </div>

      <div className="@container overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            screenReaderInstructions: { draggable: t('a11y.instructions') },
            announcements: {
              onDragStart: ({ active }) =>
                t('a11y.picked', { title: titleOf(active.id) }),
              onDragOver: ({ active, over }) =>
                over
                  ? t('a11y.over', {
                      title: titleOf(active.id),
                      position: positionOf(over.id),
                    })
                  : undefined,
              onDragEnd: ({ active, over }) =>
                over
                  ? t('a11y.dropped', {
                      title: titleOf(active.id),
                      position: positionOf(over.id),
                    })
                  : undefined,
              onDragCancel: ({ active }) =>
                t('a11y.cancelled', { title: titleOf(active.id) }),
            },
          }}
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
                  className={cn(head, 'hidden w-10 text-right @sm:table-cell')}
                >
                  #
                </th>
                <th scope="col" className={cn(head, 'w-16')}>
                  <span className="sr-only">{t('preview')}</span>
                </th>
                <th scope="col" className={head}>
                  {tTable('product')}
                </th>
                <th scope="col" className={cn(head, WIDE_CELL)}>
                  {tTable('category')}
                </th>
                <th scope="col" className={cn(head, WIDE_CELL)}>
                  {tTable('status')}
                </th>
                <th scope="col" className={head}>
                  <span className="sr-only">{tTable('actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <SortableContext
                items={shown}
                strategy={verticalListSortingStrategy}
                disabled={!draggable}
              >
                {shown.map((id, index) => {
                  const product = byId.get(id);
                  return product ? (
                    <ProductOrderRow
                      key={id}
                      product={product}
                      title={titleOf(id)}
                      position={positionOf(id)}
                      draggable={draggable}
                      {...(index > 0 && {
                        onMoveToTop: () => moveTo(id, shown[0]),
                      })}
                      {...(index < shown.length - 1 && {
                        onMoveToBottom: () => moveTo(id, shown.at(-1)),
                      })}
                    />
                  ) : null;
                })}
              </SortableContext>
            </tbody>
          </table>
        </DndContext>
      </div>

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

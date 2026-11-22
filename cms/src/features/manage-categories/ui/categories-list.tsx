'use client';

import { useId, useState, useTransition } from 'react';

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
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { useTranslations } from 'next-intl';

import {
  getCategoryTitle,
  getImageThumbnail,
  type AdminCategory,
} from '@/entities/category';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import {
  reorderCategoriesAction,
  type ManageCategoriesErrorKey,
} from '../api/manage-categories-actions';

interface CategoriesListProps {
  categories: AdminCategory[];
}

/**
 * Site categories in storefront order. Rows are dragged by the handle (pointer, touch or
 * keyboard) and the new order is saved on drop; on a failure the list goes back to the server order.
 */
export function CategoriesList({ categories }: CategoriesListProps) {
  const t = useTranslations('categories.list');
  const tErrors = useTranslations('categories.manageErrors');
  const router = useRouter();
  const [items, setItems] = useState(categories);
  const [error, setError] = useState<ManageCategoriesErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  // dnd-kit numbers its aria-describedby ids with a global counter: a stable id avoids a hydration mismatch
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const ids = items.map(item => item.id);
  const titleOf = (id: string | number) => {
    const category = items.find(item => item.id === id);
    return category ? getCategoryTitle(category) : String(id);
  };
  const positionOf = (id: string | number) => ids.indexOf(String(id)) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const next = arrayMove(
      items,
      ids.indexOf(String(active.id)),
      ids.indexOf(String(over.id)),
    );
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderCategoriesAction(next.map(c => c.id));
      if (!result.ok) {
        setError(result.error);
        setItems(categories);
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('hint')}
      </Text>
      {error ? (
        <Text role="alert" size="sm" variant="destructive">
          {tErrors(error)}
        </Text>
      ) : null}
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
        <ol
          className={cn(
            'flex flex-col rounded-xl border border-border bg-card shadow-card transition-opacity duration-(--dur-normal)',
            isPending && 'opacity-60',
          )}
        >
          <SortableContext
            items={ids}
            strategy={verticalListSortingStrategy}
            disabled={isPending}
          >
            {items.map(category => (
              <CategoryRow key={category.id} category={category} />
            ))}
          </SortableContext>
        </ol>
      </DndContext>
    </div>
  );
}

/** One category, draggable by its handle. */
function CategoryRow({ category }: { category: AdminCategory }) {
  const t = useTranslations('categories.list');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });
  const thumbnail = getImageThumbnail(category);
  const title = getCategoryTitle(category);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('dragHandle', { title })}
        className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground-emphasis focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Icon name="drag-handle" />
      </button>
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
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
            style={{ objectPosition: category.image?.objectPosition }}
            className="size-full object-cover"
          />
        ) : (
          <Icon name="categories" className="size-5 text-muted-foreground" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <AppLink
          href={routes.catalog.category(category.id)}
          className="truncate font-medium text-foreground-emphasis hover:underline"
        >
          {title}
        </AppLink>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span className="font-mono">{category.slug}</span>
          <span>{category.isActive ? t('active') : t('hidden')}</span>
          {category.external ? (
            <span
              className={cn(category.external.missingAt && 'text-destructive')}
            >
              {category.external.missingAt
                ? t('crmMissing', { name: category.external.name })
                : t('crmLinked', { name: category.external.name })}
            </span>
          ) : (
            <span>{t('crmNone')}</span>
          )}
        </span>
      </div>
      <Button asChild variant="ghost" size="icon">
        <AppLink
          href={routes.catalog.category(category.id)}
          aria-label={t('edit', { title })}
        >
          <Icon name="edit" />
        </AppLink>
      </Button>
    </li>
  );
}

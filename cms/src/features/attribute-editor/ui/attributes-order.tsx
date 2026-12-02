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

import { type Attribute } from '@/entities/product';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { reorderAttributesAction } from '../api/attribute-actions';
import { type AttributeErrorKey } from '../model/attribute.schema';

const titleOf = (attribute: Attribute) =>
  attribute.names.find(name => name.languageCode === 'uk')?.text ??
  attribute.key;

function OrderRow({ attribute }: { attribute: Attribute }) {
  const t = useTranslations('attributes');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: attribute.key });
  const title = titleOf(attribute);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card px-3 py-2 first:rounded-t-xl last:rounded-b-xl last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('values.dragHandle', { title })}
        className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground-emphasis focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Icon name="drag-handle" />
      </button>
      <span className="min-w-0 flex-1 truncate font-medium text-foreground-emphasis">
        {title}
      </span>
      <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline">
        {attribute.key}
      </span>
      <Button asChild variant="ghost" size="icon">
        <AppLink
          href={routes.catalog.attribute(attribute.key)}
          aria-label={t('table.editAria', { title })}
          title={t('table.edit')}
        >
          <Icon name="edit" />
        </AppLink>
      </Button>
    </li>
  );
}

/**
 * The global attribute order (product page specifications, variant options, the catalog without a
 * category keeps its own list). Dragged by the handle, saved on drop; on a failure the list goes
 * back to the server order.
 */
export function AttributesOrder({ attributes }: { attributes: Attribute[] }) {
  const t = useTranslations('attributes');
  const router = useRouter();
  const [items, setItems] = useState(attributes);
  // A refresh after a change brings new props: show them
  const [shownProps, setShownProps] = useState(attributes);
  if (attributes !== shownProps) {
    setShownProps(attributes);
    setItems(attributes);
  }
  const [error, setError] = useState<AttributeErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  // dnd-kit numbers its aria-describedby ids with a global counter: a stable id avoids a hydration mismatch
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const keys = items.map(item => item.key);
  const nameOf = (id: string | number) => {
    const attribute = items.find(item => item.key === id);
    return attribute ? titleOf(attribute) : String(id);
  };
  const positionOf = (id: string | number) => keys.indexOf(String(id)) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const next = arrayMove(
      items,
      keys.indexOf(String(active.id)),
      keys.indexOf(String(over.id)),
    );
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderAttributesAction(next.map(item => item.key));
      if (!result.ok) {
        setError(result.error);
        setItems(attributes);
      }
      router.refresh();
    });
  };

  if (items.length < 2) {
    return null;
  }

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('order.title')}
        </Heading>
        <Text size="sm" variant="muted">
          {t('order.hint')}
        </Text>
      </div>
      {error ? (
        <Text role="alert" size="sm" variant="destructive">
          {t(`errors.${error}`)}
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
              t('a11y.picked', { title: nameOf(active.id) }),
            onDragOver: ({ active, over }) =>
              over
                ? t('a11y.over', {
                    title: nameOf(active.id),
                    position: positionOf(over.id),
                  })
                : undefined,
            onDragEnd: ({ active, over }) =>
              over
                ? t('a11y.dropped', {
                    title: nameOf(active.id),
                    position: positionOf(over.id),
                  })
                : undefined,
            onDragCancel: ({ active }) =>
              t('a11y.cancelled', { title: nameOf(active.id) }),
          },
        }}
      >
        <ol
          className={cn(
            'flex flex-col rounded-xl border border-border bg-card transition-opacity duration-(--dur-normal)',
            isPending && 'opacity-60',
          )}
        >
          <SortableContext
            items={keys}
            strategy={verticalListSortingStrategy}
            disabled={isPending}
          >
            {items.map(attribute => (
              <OrderRow key={attribute.key} attribute={attribute} />
            ))}
          </SortableContext>
        </ol>
      </DndContext>
    </Card>
  );
}

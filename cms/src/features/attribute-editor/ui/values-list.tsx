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

import { type Attribute, type AttributeOption } from '@/entities/product';
import { useRouter } from '@/shared/i18n/navigation';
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
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { ValueDialog } from './value-dialog';
import {
  deleteValueAction,
  reorderValuesAction,
} from '../api/attribute-actions';
import { type AttributeErrorKey } from '../model/attribute.schema';

const labelOf = (value: AttributeOption, locale: 'uk' | 'en') =>
  value.labels.find(label => label.languageCode === locale)?.text;

const titleOf = (value: AttributeOption) =>
  labelOf(value, 'uk') ?? value.valueKey;

function DeleteValueButton({
  attributeKey,
  value,
  onDeleted,
}: {
  attributeKey: string;
  value: AttributeOption;
  onDeleted: () => void;
}) {
  const t = useTranslations('attributes');
  const [error, setError] = useState<AttributeErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const title = titleOf(value);

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await deleteValueAction(attributeKey, value.id);
      if (result.ok) {
        onDeleted();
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
          aria-label={t('values.delete', { title })}
          // A value products store can't be deleted: say why instead of offering it
          disabled={value.usageCount > 0}
          title={
            value.usageCount > 0
              ? t('values.inUseHint', { count: value.usageCount })
              : undefined
          }
        >
          <Icon name="delete" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>
          {t('values.deleteTitle', { title })}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {t('values.deleteDescription')}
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
              {t('values.deleteConfirm')}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ValueRow({
  attributeKey,
  value,
  onChanged,
}: {
  attributeKey: string;
  value: AttributeOption;
  onChanged: () => void;
}) {
  const t = useTranslations('attributes');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: value.id });
  const title = titleOf(value);
  const labelEn = labelOf(value, 'en');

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
        aria-label={t('values.dragHandle', { title })}
        className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground-emphasis focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Icon name="drag-handle" />
      </button>
      {value.swatch ? (
        <span
          aria-hidden="true"
          className="size-6 shrink-0 rounded-full border border-border"
          // A data colour from the CMS, not a design token
          style={{ backgroundColor: value.swatch }}
        />
      ) : null}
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
          <span className="font-mono">{value.valueKey}</span>
          {value.swatch ? (
            <span className="font-mono">{value.swatch}</span>
          ) : null}
          <span>{t('values.usage', { count: value.usageCount })}</span>
        </span>
      </div>
      <div className="flex shrink-0 gap-1">
        <ValueDialog
          attributeKey={attributeKey}
          value={value}
          onSaved={onChanged}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('values.edit', { title })}
            >
              <Icon name="edit" />
            </Button>
          }
        />
        <DeleteValueButton
          attributeKey={attributeKey}
          value={value}
          onDeleted={onChanged}
        />
      </div>
    </li>
  );
}

/**
 * Values of a list attribute in the order of filters and forms. Rows are dragged by the handle
 * (pointer, touch or keyboard) and the order is saved on drop; on a failure the list goes back to
 * the server order. Create, edit and delete happen in dialogs.
 */
export function ValuesList({ attribute }: { attribute: Attribute }) {
  const t = useTranslations('attributes');
  const router = useRouter();
  const refresh = () => router.refresh();
  const [items, setItems] = useState(attribute.values);
  // A refresh after a change brings new props: show them
  const [shownProps, setShownProps] = useState(attribute.values);
  if (attribute.values !== shownProps) {
    setShownProps(attribute.values);
    setItems(attribute.values);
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
  const ids = items.map(item => item.id);
  const nameOf = (id: string | number) => {
    const value = items.find(item => item.id === id);
    return value ? titleOf(value) : String(id);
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
      const result = await reorderValuesAction(
        attribute.key,
        next.map(item => item.id),
      );
      if (!result.ok) {
        setError(result.error);
        setItems(attribute.values);
      }
      router.refresh();
    });
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading headingLevel="h2" variant="card">
          {t('values.title')}
        </Heading>
        <ValueDialog
          attributeKey={attribute.key}
          onSaved={refresh}
          trigger={
            <Button>
              <Icon name="add" />
              {t('values.new')}
            </Button>
          }
        />
      </div>
      {items.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('values.empty')}
        </Text>
      ) : (
        <div className="flex flex-col gap-3">
          <Text size="sm" variant="muted">
            {t('values.hint')}
          </Text>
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
              screenReaderInstructions: {
                draggable: t('a11y.instructions'),
              },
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
                items={ids}
                strategy={verticalListSortingStrategy}
                disabled={isPending}
              >
                {items.map(value => (
                  <ValueRow
                    key={value.id}
                    attributeKey={attribute.key}
                    value={value}
                    onChanged={refresh}
                  />
                ))}
              </SortableContext>
            </ol>
          </DndContext>
        </div>
      )}
    </Card>
  );
}

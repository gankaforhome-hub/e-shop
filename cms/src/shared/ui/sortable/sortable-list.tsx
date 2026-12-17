'use client';

import { type ReactNode, useId } from 'react';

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
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

/** What screen readers hear while an item moves (`useSortableTexts` builds it from the dictionary). */
export interface SortableTexts {
  instructions: string;
  picked: (title: string) => string;
  over: (title: string, position: number) => string;
  dropped: (title: string, position: number) => string;
  cancelled: (title: string) => string;
}

interface SortableListProps {
  /** Item ids in their current order */
  ids: readonly string[];
  /** An item was dropped elsewhere: indexes in `ids` */
  onMove: (from: number, to: number) => void;
  /** An item's name for the announcements */
  titleOf: (id: string) => string;
  texts: SortableTexts;
  /** `grid`: cards in rows and columns; `list`: one column (default) */
  layout?: 'list' | 'grid';
  disabled?: boolean;
  /** The list element itself (`ol`, `tbody`…) with items that call `useSortableItem` */
  children: ReactNode;
}

/**
 * Drag-and-drop order for a list or a grid (dnd-kit): pointer (after 4 px, so clicks still click),
 * touch and keyboard, with spoken announcements. Renders no element of its own; the caller keeps
 * its markup and gets `onMove(from, to)`.
 */
export function SortableList({
  ids,
  onMove,
  titleOf,
  texts,
  layout = 'list',
  disabled = false,
  children,
}: SortableListProps) {
  // dnd-kit numbers its aria-describedby ids with a global counter: a stable id avoids a hydration mismatch
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const name = (id: string | number) => titleOf(String(id));
  const position = (id: string | number) => ids.indexOf(String(id)) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: texts.instructions },
        announcements: {
          onDragStart: ({ active }) => texts.picked(name(active.id)),
          onDragOver: ({ active, over }) =>
            over ? texts.over(name(active.id), position(over.id)) : undefined,
          onDragEnd: ({ active, over }) =>
            over
              ? texts.dropped(name(active.id), position(over.id))
              : undefined,
          onDragCancel: ({ active }) => texts.cancelled(name(active.id)),
        },
      }}
    >
      <SortableContext
        items={[...ids]}
        strategy={
          layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy
        }
        disabled={disabled}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}

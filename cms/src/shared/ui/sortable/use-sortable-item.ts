'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

/**
 * One item of a `SortableList`: put `itemRef` + `itemStyle` on the moving element (`li`, `tr`…) and
 * `handleProps` on what is grabbed (a `DragHandle`, or the whole card).
 */
export function useSortableItem(id: string, disabled = false) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return {
    itemRef: setNodeRef,
    itemStyle: { transform: CSS.Translate.toString(transform), transition },
    isDragging,
    handleProps: { ref: setActivatorNodeRef, ...attributes, ...listeners },
  };
}

export type SortableHandleProps = ReturnType<
  typeof useSortableItem
>['handleProps'];

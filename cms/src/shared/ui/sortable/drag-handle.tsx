'use client';

import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

import { type SortableHandleProps } from './use-sortable-item';

interface DragHandleProps {
  handleProps: SortableHandleProps;
  /** "Drag «Plates»": names what moves */
  label: string;
  disabled?: boolean;
  className?: string;
}

/** The ⋮⋮ grip of a sortable row: grab with the pointer, or focus it and press Space. */
export function DragHandle({
  handleProps,
  label,
  disabled = false,
  className,
}: DragHandleProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      className={cn(
        'flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground-emphasis focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-default disabled:opacity-50',
        className,
      )}
      {...handleProps}
    >
      <Icon name="drag-handle" />
    </button>
  );
}

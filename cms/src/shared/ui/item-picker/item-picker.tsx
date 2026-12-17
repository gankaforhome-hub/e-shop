'use client';

import { arrayMove } from '@dnd-kit/sortable';

import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import {
  DragHandle,
  SortableList,
  type SortableTexts,
  useSortableItem,
} from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

import {
  type ItemPickerOption,
  ItemSearch,
  type ItemSearchTexts,
  ItemText,
} from './item-search';

export interface ItemPickerTexts extends ItemSearchTexts {
  /** Shown instead of the search once `max` items are chosen. */
  limitReached: string;
  empty: string;
  /** Label of a row's drag handle. */
  dragHandle: string;
  /** What screen readers hear while a row moves (`useSortableTexts()`). */
  sortable: SortableTexts;
  remove: string;
}

interface ItemPickerProps {
  options: readonly ItemPickerOption[];
  /** Chosen ids, in order. */
  value: readonly string[];
  onChange: (ids: string[]) => void;
  max: number;
  texts: ItemPickerTexts;
  disabled?: boolean;
}

interface ChosenRowProps {
  option: ItemPickerOption;
  position: number;
  texts: ItemPickerTexts;
  disabled: boolean;
  onRemove: () => void;
}

function ChosenRow({
  option,
  position,
  texts,
  disabled,
  onRemove,
}: ChosenRowProps) {
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    option.id,
    disabled,
  );

  return (
    <li
      ref={itemRef}
      style={itemStyle}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card p-2 first:rounded-t-lg last:rounded-b-lg last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <DragHandle
        handleProps={handleProps}
        label={`${texts.dragHandle}: ${option.title}`}
        disabled={disabled}
      />
      <Text as="span" size="sm" variant="muted" className="w-5 text-center">
        {position}
      </Text>
      <Thumbnail src={option.imageUrl} />
      <ItemText option={option} />
      <Button
        type="button"
        variant="ghostDestructive"
        size="icon"
        aria-label={`${texts.remove}: ${option.title}`}
        disabled={disabled}
        onClick={onRemove}
      >
        <Icon name="close" />
      </Button>
    </li>
  );
}

/**
 * An ordered list of chosen items (dragged by the handle, also with the keyboard; removed by the
 * cross) plus `ItemSearch` that adds more, up to `max`. Everything happens in the browser: the
 * caller passes every option at once.
 */
export function ItemPicker({
  options,
  value,
  onChange,
  max,
  texts,
  disabled = false,
}: ItemPickerProps) {
  const byId = new Map(options.map(option => [option.id, option]));
  const chosen = value.flatMap(id => byId.get(id) ?? []);
  const free = options.filter(option => !value.includes(option.id));

  const onMove = (from: number, to: number) =>
    onChange(arrayMove([...value], from, to));

  return (
    <div className="flex flex-col gap-3">
      {chosen.length > 0 ? (
        <SortableList
          ids={value}
          onMove={onMove}
          titleOf={id => byId.get(id)?.title ?? id}
          texts={texts.sortable}
          disabled={disabled}
        >
          <ol className="flex flex-col rounded-lg border border-border bg-card">
            {chosen.map((option, index) => (
              <ChosenRow
                key={option.id}
                option={option}
                position={index + 1}
                texts={texts}
                disabled={disabled}
                onRemove={() => onChange(value.filter(id => id !== option.id))}
              />
            ))}
          </ol>
        </SortableList>
      ) : (
        <Text size="sm" variant="muted">
          {texts.empty}
        </Text>
      )}

      {value.length >= max ? (
        <Text size="sm" variant="muted">
          {texts.limitReached}
        </Text>
      ) : (
        <ItemSearch
          options={free}
          onPick={id => onChange([...value, id])}
          keepOpen={value.length + 1 < max}
          texts={texts}
          disabled={disabled}
        />
      )}
    </div>
  );
}

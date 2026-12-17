'use client';

import { useId, useState } from 'react';

import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

/** A row the picker can list (product, collection…); the caller maps its data to it. */
export type ItemPickerOption = {
  id: string;
  title: string;
  /** Second line, e.g. a SKU; also searched. */
  subtitle?: string;
  imageUrl?: string;
  /** Short warning shown next to the subtitle, e.g. "Not on the site". */
  note?: string;
};

export interface ItemSearchTexts {
  searchLabel: string;
  searchPlaceholder: string;
  noResults: string;
}

interface ItemSearchProps {
  /** What can be added now (the caller leaves out the chosen ones). */
  options: readonly ItemPickerOption[];
  onPick: (id: string) => void;
  texts: ItemSearchTexts;
  /** After a pick: false closes the list (the last free place was taken). */
  keepOpen?: boolean;
  disabled?: boolean;
}

const normalize = (text: string) => text.toLocaleLowerCase().trim();

export function ItemText({ option }: { option: ItemPickerOption }) {
  const second = [option.subtitle, option.note].filter(Boolean).join(' · ');
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <Text
        as="span"
        size="sm"
        weight="medium"
        variant="emphasis"
        className="truncate"
      >
        {option.title}
      </Text>
      {second ? (
        <Text as="span" size="xs" variant="muted" className="truncate">
          {second}
        </Text>
      ) : null}
    </span>
  );
}

/**
 * A search box that adds options: focusing it lists every option, typing narrows it by title and
 * subtitle, a click or ↑ / ↓ + Enter picks one. Everything happens in the browser.
 */
export function ItemSearch({
  options,
  onPick,
  texts,
  keepOpen = true,
  disabled = false,
}: ItemSearchProps) {
  const searchId = useId();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  // Keyboard highlight in the open list; -1: none
  const [active, setActive] = useState(-1);

  const needle = normalize(query);
  const results = needle
    ? options.filter(option =>
        normalize(`${option.title} ${option.subtitle ?? ''}`).includes(needle),
      )
    : options;
  const optionId = (index: number) => `${listId}-${index}`;

  const pick = (id: string) => {
    onPick(id);
    setQuery('');
    setActive(-1);
    // The list stays open while there is room: several picks in a row
    if (!keepOpen) {
      setOpen(false);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (results.length > 0) {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActive(current =>
          current < 0 && step < 0
            ? results.length - 1
            : (current + step + results.length) % results.length,
        );
      }
    } else if (event.key === 'Enter') {
      // Never submits the surrounding form from the search box
      event.preventDefault();
      const option = open ? results[active] : undefined;
      if (option) {
        pick(option.id);
      }
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={searchId} className="sr-only">
        {texts.searchLabel}
      </label>
      <Input
        id={searchId}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && results[active] ? optionId(active) : undefined
        }
        value={query}
        placeholder={texts.searchPlaceholder}
        autoComplete="off"
        disabled={disabled}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        onChange={event => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
      />
      {open ? (
        results.length > 0 ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={texts.searchLabel}
            // Keeps the focus in the search box on any press inside the list (options and its
            // scrollbar), so the box's blur doesn't close the list; scrolling still works
            onMouseDown={event => event.preventDefault()}
            className="flex max-h-80 flex-col overflow-y-auto rounded-lg border border-border bg-card"
          >
            {results.map((option, index) => (
              <li
                key={option.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                // The keyboard highlight stays in view in a long list
                ref={
                  index === active
                    ? node => node?.scrollIntoView({ block: 'nearest' })
                    : undefined
                }
                onClick={() => pick(option.id)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 p-2 hover:bg-accent',
                  index === active && 'bg-accent',
                )}
              >
                <Thumbnail src={option.imageUrl} />
                <ItemText option={option} />
                <Icon name="add" className="shrink-0 text-muted-foreground" />
              </li>
            ))}
          </ul>
        ) : (
          <Text id={listId} size="sm" variant="muted">
            {texts.noResults}
          </Text>
        )
      ) : null}
    </div>
  );
}

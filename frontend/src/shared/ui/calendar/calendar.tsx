'use client';

import { type ComponentProps } from 'react';

import { DayPicker } from 'react-day-picker';

import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

export type CalendarProps = ComponentProps<typeof DayPicker>;

/**
 * shadcn-style month calendar on `react-day-picker` v9 (no vendor CSS: every part is styled
 * with tokens here). Pass `locale` from `react-day-picker/locale` for localized month/day names.
 */
export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('font-caption text-foreground p-3', className)}
      classNames={{
        months: 'relative flex flex-col',
        month: 'flex w-full flex-col gap-3',
        nav: 'absolute inset-x-0 top-0 flex h-9 items-center justify-between',
        button_previous:
          'hover:bg-muted focus-visible:ring-ring inline-flex size-9 items-center justify-center rounded-md outline-none focus-visible:ring-2 disabled:opacity-40',
        button_next:
          'hover:bg-muted focus-visible:ring-ring inline-flex size-9 items-center justify-center rounded-md outline-none focus-visible:ring-2 disabled:opacity-40',
        month_caption: 'flex h-9 items-center justify-center px-9',
        dropdowns: 'flex items-center gap-1.5 text-sm font-medium',
        dropdown_root:
          'border-input has-focus:border-foreground-emphasis has-focus:ring-ring/15 has-focus:ring-3 relative rounded-md border',
        dropdown: 'absolute inset-0 cursor-pointer opacity-0',
        caption_label:
          'flex h-8 items-center gap-1 rounded-md pl-2 pr-1 text-sm font-medium [&>svg]:size-3.5',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday:
          'text-muted-foreground flex-1 select-none text-[0.8rem] font-normal',
        week: 'mt-1 flex w-full',
        day: 'group/day relative size-9 p-0 text-center text-sm',
        day_button:
          'hover:bg-muted focus-visible:ring-ring duration-(--dur-fast) inline-flex size-9 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 group-data-[selected]/day:bg-action-primary group-data-[selected]/day:text-action-primary-foreground',
        today: 'font-semibold',
        outside: 'text-muted-foreground opacity-60',
        disabled: 'text-muted-foreground pointer-events-none opacity-40',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName }) => (
          <Icon
            name={
              orientation === 'left'
                ? 'chevron-left'
                : orientation === 'right'
                  ? 'chevron-right'
                  : 'chevron-down'
            }
            size={16}
            className={chevronClassName}
          />
        ),
      }}
      {...props}
    />
  );
}

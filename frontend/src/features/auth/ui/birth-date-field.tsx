'use client';

import { useState } from 'react';

import { enUS, uk } from 'react-day-picker/locale';
import { useController, useFormContext } from 'react-hook-form';

import { useLocale } from 'next-intl';

import { type AccountDict } from '@/shared/i18n/types';
import { cn } from '@/shared/lib/utils';
import { Calendar } from '@/shared/ui/calendar';
import { ErrorMessage } from '@/shared/ui/error-message';
import { Icon } from '@/shared/ui/icon';
import { getInputClasses } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';

import {
  getBirthDateBounds,
  isoToLocalDate,
  toDisplayFromDate,
  toIsoBirthDate,
} from '../lib/birth-date';
import { type AccountErrorKey } from '../model/auth.schema';

interface BirthDateValues {
  birthDate?: string | undefined;
}

interface BirthDateFieldProps {
  dict: AccountDict;
  idPrefix: string;
}

/**
 * Optional date of birth; must sit inside a `FormProvider` whose form has a `birthDate` field.
 * The field is a button that opens a page-locale `Calendar` (month and year dropdowns) limited
 * to the accepted range, so nothing can be mistyped; not `type="date"`, whose picker follows the
 * browser's locale. A picked date can be cleared (the field is optional).
 */
export function BirthDateField({ dict, idPrefix }: BirthDateFieldProps) {
  const { control } = useFormContext<BirthDateValues>();
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: 'birthDate' });
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const locale = useLocale();
  const fieldId = `${idPrefix}-birth-date`;
  const value = field.value ?? '';
  const selectedDate = isoToLocalDate(toIsoBirthDate(value));
  const errorText = error?.message
    ? dict.errors[error.message as AccountErrorKey]
    : undefined;

  const bounds = getBirthDateBounds(new Date());
  const minDate = isoToLocalDate(bounds.min);
  const maxDate = isoToLocalDate(bounds.max);

  const onCalendarSelect = (date: Date | undefined) => {
    field.onChange(date ? toDisplayFromDate(date) : '');
    setIsCalendarOpen(false);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId}>{dict.fields.birthDate}</Label>
        <Popover
          open={isCalendarOpen}
          onOpenChange={open => {
            setIsCalendarOpen(open);
            if (!open) {
              field.onBlur();
            }
          }}
        >
          <div className="relative">
            <PopoverTrigger asChild>
              <button
                ref={field.ref}
                id={fieldId}
                type="button"
                aria-invalid={Boolean(errorText)}
                className={cn(
                  getInputClasses(Boolean(errorText), 'pr-12 text-left'),
                  !value && 'text-muted-foreground/80',
                )}
              >
                {value || dict.fields.birthDatePlaceholder}
              </button>
            </PopoverTrigger>
            {value ? (
              <button
                type="button"
                aria-label={dict.fields.birthDateClear}
                onClick={() => field.onChange('')}
                className="text-foreground/60 hover:text-foreground-emphasis focus-visible:ring-ring duration-(--dur-fast) size-9.5 absolute right-1.5 top-1.5 inline-flex items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2"
              >
                <Icon name="close" size={18} />
              </button>
            ) : (
              <Icon
                name="calendar"
                size={20}
                aria-hidden
                className="text-foreground/60 pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
              />
            )}
          </div>
          <PopoverContent
            align="start"
            className="border-border rounded-md border p-0"
          >
            <Calendar
              mode="single"
              locale={locale === 'en' ? enUS : uk}
              captionLayout="dropdown"
              selected={selectedDate}
              defaultMonth={selectedDate ?? maxDate}
              startMonth={minDate}
              endMonth={maxDate}
              disabled={[
                ...(minDate ? [{ before: minDate }] : []),
                ...(maxDate ? [{ after: maxDate }] : []),
              ]}
              onSelect={onCalendarSelect}
              autoFocus
            />
          </PopoverContent>
        </Popover>
        <div className="min-h-4">
          <ErrorMessage error={errorText} />
        </div>
      </div>
    </div>
  );
}

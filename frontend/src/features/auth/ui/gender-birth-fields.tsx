'use client';

import { type ChangeEvent, useState } from 'react';

import { enUS, uk } from 'react-day-picker/locale';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { useLocale } from 'next-intl';

import { genders, type Gender } from '@/entities/customer';
import { type AccountDict } from '@/shared/i18n/types';
import { Calendar } from '@/shared/ui/calendar';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio-group';
import { Text } from '@/shared/ui/text';

import {
  formatBirthDateInput,
  getBirthDateBounds,
  isoToLocalDate,
  toDisplayFromDate,
  toIsoBirthDate,
} from '../lib/birth-date';
import { type AccountErrorKey } from '../model/auth.schema';

interface GenderBirthValues {
  gender?: Gender | undefined;
  birthDate?: string | undefined;
}

interface GenderBirthFieldsProps {
  dict: AccountDict;
  idPrefix: string;
}

/**
 * Optional gender and date of birth; must sit inside a `FormProvider` whose form has both fields.
 * The date is a masked text field (`ДД.ММ.РРРР` / `DD.MM.YYYY` placeholder from the dictionary),
 * not `type="date"`: the native picker shows the browser's locale, not the page's. The calendar
 * button opens a page-locale `Calendar` limited to the accepted range. Future dates
 * and anyone under the minimum age are refused by the schema.
 */
export function GenderBirthFields({ dict, idPrefix }: GenderBirthFieldsProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<GenderBirthValues>();
  const birthDateError = errors.birthDate?.message;
  const genderLabelId = `${idPrefix}-gender-label`;
  const birthDateField = register('birthDate');
  const birthDate = useWatch({ control, name: 'birthDate' });
  const selectedDate = isoToLocalDate(toIsoBirthDate(birthDate ?? ''));
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const locale = useLocale();
  // Mask before RHF reads the value, so the form state and the field agree
  const onBirthDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    event.target.value = formatBirthDateInput(event.target.value);
    return birthDateField.onChange(event);
  };
  const onCalendarSelect = (date: Date | undefined) => {
    if (date) {
      setValue('birthDate', toDisplayFromDate(date), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    }
    setIsCalendarOpen(false);
  };
  const bounds = getBirthDateBounds(new Date());
  const minDate = isoToLocalDate(bounds.min);
  const maxDate = isoToLocalDate(bounds.max);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Text
          as="span"
          id={genderLabelId}
          className="font-caption ml-1 text-base xl:text-lg"
        >
          {dict.fields.gender}
        </Text>
        <Controller
          name="gender"
          control={control}
          render={({ field }) => (
            <RadioGroup
              value={field.value ?? ''}
              onValueChange={value => field.onChange(value || undefined)}
              aria-labelledby={genderLabelId}
              className="flex flex-wrap gap-x-5 gap-y-3 py-2.5"
            >
              {genders.map(gender => (
                <label
                  key={gender}
                  className="font-caption text-foreground flex cursor-pointer items-center gap-2 text-sm md:text-base"
                >
                  <RadioGroupItem value={gender} />
                  {dict.profile.gender[gender]}
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-birth-date`}>
          {dict.fields.birthDate}
        </Label>
        <div className="relative">
          <Input
            id={`${idPrefix}-birth-date`}
            type="text"
            inputMode="numeric"
            autoComplete="bday"
            maxLength={10}
            placeholder={dict.fields.birthDatePlaceholder}
            className="pr-12"
            error={
              birthDateError
                ? dict.errors[birthDateError as AccountErrorKey]
                : undefined
            }
            {...birthDateField}
            onChange={onBirthDateChange}
          />
          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger
              type="button"
              aria-label={dict.fields.birthDatePicker}
              className="text-foreground/60 hover:text-foreground-emphasis focus-visible:ring-ring duration-(--dur-fast) size-9.5 absolute right-1.5 top-1.5 inline-flex items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2"
            >
              <Icon name="calendar" size={20} />
            </PopoverTrigger>
            <PopoverContent
              align="end"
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
        </div>
      </div>
    </div>
  );
}

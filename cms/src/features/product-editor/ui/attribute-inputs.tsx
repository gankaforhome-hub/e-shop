'use client';

import {
  Controller,
  type Control,
  type UseFormRegister,
} from 'react-hook-form';

import { useLocale, useTranslations } from 'next-intl';

import { ATTRIBUTE_UNITS, pickText, type Attribute } from '@/entities/product';
import { cn } from '@/shared/lib/utils';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import { type ProductFormInput } from '../model/product.schema';

/** Where the values live: the product's own attributes or one variant's. */
export type AttributesPath = 'attributes' | `variants.${number}.attributes`;

interface AttributeInputsProps {
  attributes: readonly Attribute[];
  path: AttributesPath;
  register: UseFormRegister<ProductFormInput>;
  control: Control<ProductFormInput>;
  /** Field ids must be unique on the page */
  idPrefix: string;
  disabled?: boolean;
  className?: string;
}

/** One input per attribute, by its type: list → select or checkboxes, number, yes / no. */
export function AttributeInputs({
  attributes,
  path,
  register,
  control,
  idPrefix,
  disabled = false,
  className,
}: AttributeInputsProps) {
  const t = useTranslations('products.attributes');
  const locale = useLocale();

  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', className)}>
      {attributes.map(attribute => {
        const id = `${idPrefix}-${attribute.key}`;
        const name = `${path}.${attribute.key}` as const;
        const label = pickText(attribute.names, locale, attribute.key);
        const valueLabel = (option: Attribute['values'][number]) =>
          pickText(option.labels, locale, option.valueKey);

        switch (attribute.type) {
          case 'ENUM':
            return (
              <FormField key={attribute.key} id={id} label={label}>
                <Select disabled={disabled} {...register(name)}>
                  <option value="">{t('notSet')}</option>
                  {attribute.values.map(option => (
                    <option key={option.id} value={option.valueKey}>
                      {valueLabel(option)}
                    </option>
                  ))}
                </Select>
              </FormField>
            );
          case 'MULTI_ENUM':
            return (
              <fieldset key={attribute.key} className="flex flex-col gap-1.5">
                <legend className="text-sm font-medium text-foreground">
                  {label}
                </legend>
                <Controller
                  control={control}
                  name={name}
                  render={({ field }) => {
                    const selected = Array.isArray(field.value)
                      ? field.value
                      : field.value
                        ? [field.value]
                        : [];
                    return (
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {attribute.values.map(option => (
                          <label
                            key={option.id}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              disabled={disabled}
                              checked={selected.includes(option.valueKey)}
                              onChange={event =>
                                field.onChange(
                                  event.target.checked
                                    ? [...selected, option.valueKey]
                                    : selected.filter(
                                        key => key !== option.valueKey,
                                      ),
                                )
                              }
                            />
                            {valueLabel(option)}
                          </label>
                        ))}
                      </div>
                    );
                  }}
                />
              </fieldset>
            );
          case 'NUMBER':
            return (
              <FormField
                key={attribute.key}
                id={id}
                label={
                  attribute.unit
                    ? `${label}, ${t(`units.${unitKey(attribute.unit)}`)}`
                    : label
                }
              >
                <Input
                  inputMode="decimal"
                  disabled={disabled}
                  {...register(name)}
                />
              </FormField>
            );
          case 'BOOLEAN':
            return (
              <FormField key={attribute.key} id={id} label={label}>
                <Select disabled={disabled} {...register(name)}>
                  <option value="">{t('notSet')}</option>
                  <option value="true">{t('yes')}</option>
                  <option value="false">{t('no')}</option>
                </Select>
              </FormField>
            );
        }
      })}
      {attributes.length === 0 ? (
        <Text size="sm" variant="muted" className="sm:col-span-2">
          {t('none')}
        </Text>
      ) : null}
    </div>
  );
}

// An unknown unit code (a new one from the API) is shown under a generic label
const unitKey = (unit: string) =>
  ATTRIBUTE_UNITS.find(key => key === unit) ?? 'other';

'use client';

import {
  useFieldArray,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';

import { useTranslations } from 'next-intl';

import { type ProductLocale } from '@/entities/product';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';

import {
  type ProductErrorKey,
  type ProductFormInput,
} from '../model/product.schema';

interface CharacteristicsFieldProps {
  locale: ProductLocale;
  control: Control<ProductFormInput>;
  register: UseFormRegister<ProductFormInput>;
  errors: NonNullable<
    FieldErrors<ProductFormInput>['translations']
  >[ProductLocale];
  disabled?: boolean;
}

const MAX_ROWS = 30;

/** Free rows "name — value" of the product page "Details" block, in one language. */
export function CharacteristicsField({
  locale,
  control,
  register,
  errors,
  disabled = false,
}: CharacteristicsFieldProps) {
  const t = useTranslations('products.characteristics');
  const tErrors = useTranslations('products.errors');
  const { fields, append, remove } = useFieldArray({
    control,
    name: `translations.${locale}.characteristics`,
  });

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-foreground">
        {t('label')}
      </legend>
      <Text size="xs" variant="muted">
        {t('hint')}
      </Text>
      {fields.map((field, index) => {
        const rowErrors = errors?.characteristics?.[index];
        const message = rowErrors?.name?.message ?? rowErrors?.value?.message;
        return (
          <div key={field.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Input
                aria-label={t('name')}
                placeholder={t('name')}
                maxLength={80}
                disabled={disabled}
                aria-invalid={Boolean(rowErrors?.name)}
                {...register(
                  `translations.${locale}.characteristics.${index}.name`,
                )}
              />
              <Input
                aria-label={t('value')}
                placeholder={t('value')}
                maxLength={200}
                disabled={disabled}
                aria-invalid={Boolean(rowErrors?.value)}
                {...register(
                  `translations.${locale}.characteristics.${index}.value`,
                )}
              />
              <Button
                type="button"
                variant="ghostDestructive"
                size="icon"
                aria-label={t('remove')}
                disabled={disabled}
                onClick={() => remove(index)}
              >
                <Icon name="delete" />
              </Button>
            </div>
            {message ? (
              <Text role="alert" size="xs" variant="destructive">
                {tErrors(message as ProductErrorKey, { detail: '' })}
              </Text>
            ) : null}
          </div>
        );
      })}
      <div>
        <Button
          type="button"
          variant="link"
          size="inline"
          disabled={disabled || fields.length >= MAX_ROWS}
          onClick={() => append({ name: '', value: '' })}
        >
          <Icon name="add" />
          {t('add')}
        </Button>
      </div>
    </fieldset>
  );
}

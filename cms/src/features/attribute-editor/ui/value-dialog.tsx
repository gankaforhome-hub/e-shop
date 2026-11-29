'use client';

import { type ReactNode, useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import { type Attribute, type AttributeOption } from '@/entities/product';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';

import { createValueAction, updateValueAction } from '../api/attribute-actions';
import {
  type AttributeErrorKey,
  toValueFormValues,
  valueFormSchema,
  type ValueFormInput,
  type ValueFormValues,
} from '../model/attribute.schema';

interface ValueDialogProps {
  attributeKey: string;
  /** Absent: a new value (goes last). */
  value?: AttributeOption;
  /** The button that opens the dialog. */
  trigger: ReactNode;
  onSaved: (attribute: Attribute) => void;
}

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** Create or edit a value: uk / en labels and an optional swatch; the key is fixed once created. */
export function ValueDialog({
  attributeKey,
  value,
  trigger,
  onSaved,
}: ValueDialogProps) {
  const t = useTranslations('attributes');
  const id = useId();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<AttributeErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ValueFormInput, unknown, ValueFormValues>({
    resolver: zodResolver(valueFormSchema),
    defaultValues: toValueFormValues(value),
    mode: 'onTouched',
  });
  const swatch = useWatch({ control, name: 'swatch' });

  const errorText = (message?: string) =>
    message ? t(`errors.${message as AttributeErrorKey}`) : undefined;
  const fieldId = (name: string) => `${id}-${name}`;

  const onOpenChange = (next: boolean) => {
    // Every opening starts from the stored values
    if (next) {
      reset(toValueFormValues(value));
      setFormError(null);
    }
    setOpen(next);
  };

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    const result = value
      ? await updateValueAction(attributeKey, value.id, values)
      : await createValueAction(attributeKey, values);
    if (result.ok) {
      setOpen(false);
      onSaved(result.attribute);
      return;
    }
    if (result.field === 'valueKey') {
      setError('valueKey', { message: result.error }, { shouldFocus: true });
    } else {
      setFormError(result.error);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent closeLabel={t('dialog.close')}>
        <DialogTitle>
          {value ? t('values.editTitle') : t('values.newTitle')}
        </DialogTitle>
        <DialogDescription>{t('values.description')}</DialogDescription>
        <form
          onSubmit={event => {
            event.stopPropagation();
            void onSubmit(event);
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            id={fieldId('uk')}
            label={t('values.labelUk')}
            error={errorText(errors.labels?.uk?.message)}
          >
            <Input maxLength={100} {...register('labels.uk')} />
          </FormField>
          <FormField
            id={fieldId('en')}
            label={t('values.labelEn')}
            hint={t('form.enHint')}
            error={errorText(errors.labels?.en?.message)}
          >
            <Input maxLength={100} lang="en" {...register('labels.en')} />
          </FormField>
          <FormField
            id={fieldId('valueKey')}
            label={t('values.key')}
            hint={value ? t('values.keyFixed') : t('values.keyHint')}
            error={errorText(errors.valueKey?.message)}
          >
            <Input
              autoComplete="off"
              spellCheck={false}
              maxLength={50}
              readOnly={Boolean(value)}
              className="font-mono read-only:bg-muted"
              {...register('valueKey')}
            />
          </FormField>
          <FormField
            id={fieldId('swatch')}
            label={t('values.swatch')}
            hint={t('values.swatchHint')}
            error={errorText(errors.swatch?.message)}
          >
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label={t('values.pickColor')}
                value={HEX_PATTERN.test(swatch) ? swatch : '#ffffff'}
                onChange={event =>
                  setValue('swatch', event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1"
              />
              <Input
                placeholder="#rrggbb"
                autoComplete="off"
                spellCheck={false}
                maxLength={7}
                className="font-mono"
                {...register('swatch')}
              />
              {swatch ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setValue('swatch', '', {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  {t('values.noSwatch')}
                </Button>
              ) : null}
            </div>
          </FormField>
          {formError ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${formError}`)}
            </Text>
          ) : null}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost" disabled={isSubmitting}>
                {t('dialog.cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t('dialog.saving')
                : value
                  ? t('dialog.save')
                  : t('dialog.create')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

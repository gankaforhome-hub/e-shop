'use client';

import { useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import {
  ATTRIBUTE_LEVELS,
  ATTRIBUTE_TYPES,
  ATTRIBUTE_UNITS,
  type Attribute,
} from '@/entities/product';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Heading } from '@/shared/ui/heading';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import {
  createAttributeAction,
  updateAttributeAction,
} from '../api/attribute-actions';
import { freeAttributeKey, toAttributeKey } from '../lib/attribute-key';
import {
  attributeFormSchema,
  type AttributeErrorKey,
  type AttributeFormInput,
  type AttributeFormValues,
  toAttributeFormValues,
} from '../model/attribute.schema';

interface AttributeFormProps {
  /** Absent: a new attribute (opens its editor once created). */
  attribute?: Attribute;
  /** The other attributes: a new key avoids theirs, a repeated name is pointed out */
  siblings?: readonly Attribute[];
}

const sameName = (a: string, b: string) =>
  a.trim().toLocaleLowerCase('uk').replace(/\s+/g, ' ') ===
  b.trim().toLocaleLowerCase('uk').replace(/\s+/g, ' ');

/**
 * Settings of an attribute: names, type, level, unit and the filter switch.
 * Key, type and level are fixed once the attribute exists (products store values by them).
 */
export function AttributeForm({
  attribute,
  siblings = [],
}: AttributeFormProps) {
  const t = useTranslations('attributes');
  const id = useId();
  const router = useRouter();
  const [formError, setFormError] = useState<AttributeErrorKey | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<AttributeFormInput, unknown, AttributeFormValues>({
    resolver: zodResolver(attributeFormSchema),
    defaultValues: toAttributeFormValues(attribute),
    mode: 'onTouched',
  });
  const [type, names] = useWatch({ control, name: ['type', 'names'] });
  const fixed = Boolean(attribute);

  // A new attribute's key follows its names (English first, else the Ukrainian one
  // transliterated) until it is typed by hand; a cleared key follows them again
  const [keyEdited, setKeyEdited] = useState(false);
  const takenKeys = new Set(siblings.map(item => item.key));
  const syncKey = () => {
    if (fixed || keyEdited) {
      return;
    }
    const { uk, en } = getValues('names');
    setValue(
      'key',
      freeAttributeKey(toAttributeKey(en) || toAttributeKey(uk), takenKeys),
      { shouldDirty: true, shouldValidate: Boolean(errors.key) },
    );
  };
  // Not an error: the same name may be wanted (the key tells them apart)
  const repeatedName = (['uk', 'en'] as const).find(
    locale =>
      names[locale].trim() &&
      siblings.some(item =>
        item.names.some(
          name =>
            name.languageCode === locale && sameName(name.text, names[locale]),
        ),
      ),
  );

  const errorText = (message?: string) =>
    message ? t(`errors.${message as AttributeErrorKey}`) : undefined;
  const fieldId = (name: string) => `${id}-${name}`;

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    setSaved(false);
    const result = attribute
      ? await updateAttributeAction(attribute.key, values)
      : await createAttributeAction(values);
    if (result.ok) {
      if (!attribute) {
        router.push(routes.catalog.attribute(result.attribute.key));
        return;
      }
      reset(toAttributeFormValues(result.attribute));
      setSaved(true);
      router.refresh();
      return;
    }
    if (result.field && result.field !== 'valueKey') {
      setError(result.field, { message: result.error }, { shouldFocus: true });
    } else {
      setFormError(result.error);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate method="post">
      <Card>
        <Heading headingLevel="h2" variant="card">
          {t('form.settings')}
        </Heading>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            id={fieldId('nameUk')}
            label={t('form.nameUk')}
            error={errorText(errors.names?.uk?.message)}
          >
            <Input
              maxLength={100}
              {...register('names.uk', { onChange: syncKey })}
            />
          </FormField>
          <FormField
            id={fieldId('nameEn')}
            label={t('form.nameEn')}
            hint={t('form.enHint')}
            error={errorText(errors.names?.en?.message)}
          >
            <Input
              maxLength={100}
              lang="en"
              {...register('names.en', { onChange: syncKey })}
            />
          </FormField>
          <FormField
            id={fieldId('key')}
            label={t('form.key')}
            hint={
              fixed
                ? t('form.keyFixed')
                : keyEdited
                  ? t('form.keyHint')
                  : t('form.keyAuto')
            }
            error={errorText(errors.key?.message)}
          >
            <Input
              autoComplete="off"
              spellCheck={false}
              maxLength={50}
              readOnly={fixed}
              className="font-mono read-only:bg-muted"
              {...register('key', {
                onChange: event => setKeyEdited(event.target.value !== ''),
              })}
            />
          </FormField>
          {repeatedName ? (
            <Text
              role="status"
              size="xs"
              variant="muted"
              className="md:col-span-2"
            >
              {t('form.repeatedName')}
            </Text>
          ) : null}
          <FormField
            id={fieldId('type')}
            label={t('form.type')}
            hint={fixed ? t('form.typeFixed') : t('form.typeHint')}
            error={errorText(errors.type?.message)}
          >
            {attribute ? (
              // Not registered: the stored value stays in the form values
              <Input
                readOnly
                value={t(`types.${attribute.type}`)}
                className="read-only:bg-muted"
              />
            ) : (
              <Select {...register('type')}>
                {ATTRIBUTE_TYPES.map(item => (
                  <option key={item} value={item}>
                    {t(`types.${item}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField
            id={fieldId('level')}
            label={t('form.level')}
            hint={t('form.levelHint')}
            error={errorText(errors.level?.message)}
          >
            {attribute ? (
              <Input
                readOnly
                value={t(`levels.${attribute.level}`)}
                className="read-only:bg-muted"
              />
            ) : (
              <Select {...register('level')}>
                {ATTRIBUTE_LEVELS.map(item => (
                  <option key={item} value={item}>
                    {t(`levels.${item}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          {type === 'NUMBER' ? (
            <FormField
              id={fieldId('unit')}
              label={t('form.unit')}
              error={errorText(errors.unit?.message)}
            >
              <Select {...register('unit')}>
                <option value="">{t('form.noUnit')}</option>
                {ATTRIBUTE_UNITS.map(unit => (
                  <option key={unit} value={unit}>
                    {t(`units.${unit}`)}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}
        </div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-primary"
            {...register('isFilterable')}
          />
          <span className="flex flex-col gap-0.5">
            <Text as="span" size="sm" weight="medium">
              {t('form.isFilterable')}
            </Text>
            <Text as="span" size="xs" variant="muted">
              {t('form.isFilterableHint')}
            </Text>
          </span>
        </label>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
          {formError ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${formError}`)}
            </Text>
          ) : null}
          {saved && !isDirty ? (
            <Text role="status" size="sm" variant="muted">
              {t('form.saved')}
            </Text>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? t('form.saving')
              : attribute
                ? t('form.save')
                : t('form.create')}
          </Button>
        </div>
      </Card>
    </form>
  );
}

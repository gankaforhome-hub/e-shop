'use client';

import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormGetValues,
  type UseFormRegister,
} from 'react-hook-form';

import { useLocale, useTranslations } from 'next-intl';

import { pickText, type Attribute } from '@/entities/product';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';

import { AttributeInputs } from './attribute-inputs';
import { type GalleryItem } from './gallery-field';
import { MediaThumb } from './media-thumb';
import {
  newVariantValues,
  type ProductErrorKey,
  type ProductFormInput,
} from '../model/product.schema';

interface VariantsEditorProps {
  control: Control<ProductFormInput>;
  register: UseFormRegister<ProductFormInput>;
  getValues: UseFormGetValues<ProductFormInput>;
  errors: FieldErrors<ProductFormInput>['variants'];
  /** Variant-level attributes of the chosen category */
  attributes: readonly Attribute[];
  gallery: GalleryItem[];
  /** The start of a proposed SKU (`001-01-003-`), or `null` when the category has no code */
  skuPreview: string | null;
  /** The category or collection differs from the saved one: unlocked SKUs are rebuilt on save */
  skuRebuilt?: boolean;
  /** A CRM is connected: the stock is its copy, shown read-only */
  stockFromCrm?: boolean;
  disabled?: boolean;
}

const MAX_VARIANTS = 50;
/**
 * The variant number of a SKU in the standard shape (`001-01-007-02` → `02`); it survives a move.
 * Letter category codes (`001-PL-…`) are the old shape, kept by SKUs already in the CRM.
 */
const STANDARD_SKU_NUMBER = /^\d{3}-(?:\d{2}|[A-Z]{2,3})-\d{3}-(\d{2})$/;

/**
 * The variants in selector order (the first active one is the default). Each has its SKU, price,
 * stock, the attributes that tell it apart and its own images from the product gallery.
 */
export function VariantsEditor({
  control,
  register,
  getValues,
  errors,
  attributes,
  gallery,
  skuPreview,
  skuRebuilt = false,
  stockFromCrm = false,
  disabled = false,
}: VariantsEditorProps) {
  const t = useTranslations('products');
  const locale = useLocale();
  const { fields, append, remove, move, insert } = useFieldArray({
    control,
    name: 'variants',
    // `id` is the variant's own id (empty for a new one), so React keys go elsewhere
    keyName: 'fieldKey',
  });
  const errorText = (message?: string) =>
    message ? t(`errors.${message as ProductErrorKey}`) : undefined;
  // Live values for the collapsed rows (`fields` keeps the values of the last reset)
  const values = useWatch({ control, name: 'variants' });

  /** "Білий · 24 см" from the variant's attribute values, in the category's order */
  const describe = (index: number) =>
    attributes
      .flatMap(attribute => {
        const raw = values?.[index]?.attributes?.[attribute.key];
        const value = Array.isArray(raw) ? raw[0] : raw;
        if (!value) {
          return [];
        }
        const option = attribute.values.find(item => item.valueKey === value);
        return option ? pickText(option.labels, locale, value) : value;
      })
      .join(' · ');

  return (
    <div className="flex flex-col gap-4">
      {fields.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('variants.empty')}
        </Text>
      ) : null}
      {fields.map((field, index) => {
        const id = (name: string) => `variant-${field.fieldKey}-${name}`;
        const fieldErrors = errors?.[index];
        const locked = field.skuLocked;
        const value = values?.[index];
        const summary = [
          value?.sku || t('variants.skuPending'),
          describe(index),
          value?.price ? `${value.price} ₴` : '',
          value?.stock ? t('variants.stockShort', { n: value.stock }) : '',
          value?.isActive === false ? t('variants.inactive') : '',
        ].filter(Boolean);

        return (
          // Saved variants start collapsed; a new one opens (the form opens the ones with errors)
          <details
            key={field.fieldKey}
            open={!field.id}
            data-variant-index={index}
            className="group rounded-lg border border-border"
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-lg p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              <div className="flex min-w-0 items-start gap-2">
                <Icon
                  name="chevron-down"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Text
                    as="span"
                    id={id('title')}
                    size="sm"
                    weight="semibold"
                    variant="emphasis"
                  >
                    {t('variants.title', { n: index + 1 })}
                    {index === 0 ? ` · ${t('variants.default')}` : ''}
                  </Text>
                  <Text
                    as="span"
                    size="xs"
                    variant="muted"
                    className="flex flex-wrap items-center gap-x-1.5"
                  >
                    {locked ? (
                      <>
                        <Icon name="lock" className="size-3" />
                        <span className="sr-only">
                          {t('variants.lockedShort')}
                        </span>
                      </>
                    ) : null}
                    <span className="font-mono">{summary[0]}</span>
                    {summary.slice(1).map(part => (
                      <span key={part}>· {part}</span>
                    ))}
                    {fieldErrors ? (
                      <span className="text-destructive">
                        · {t('variants.hasErrors')}
                      </span>
                    ) : null}
                  </Text>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('variants.up')}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <Icon name="arrow-up" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('variants.down')}
                  disabled={disabled || index === fields.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <Icon name="arrow-down" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('variants.duplicate')}
                  disabled={disabled || fields.length >= MAX_VARIANTS}
                  onClick={() => {
                    // A copy is a new variant: its own SKU, the same price and attributes
                    const source = getValues(`variants.${index}`);
                    insert(index + 1, {
                      ...source,
                      id: '',
                      sku: '',
                      skuLocked: false,
                    });
                  }}
                >
                  <Icon name="add" />
                </Button>
                <Button
                  type="button"
                  variant="ghostDestructive"
                  size="icon"
                  // The CRM keeps a sent variant: it can only be switched off
                  aria-label={t(
                    locked ? 'variants.removeLocked' : 'variants.remove',
                  )}
                  title={locked ? t('variants.removeLocked') : undefined}
                  disabled={disabled || locked}
                  onClick={() => remove(index)}
                >
                  <Icon name="delete" />
                </Button>
              </div>
            </summary>

            <div className="flex flex-col gap-4 border-t border-border p-4">
              {locked ? (
                <Text
                  size="xs"
                  variant="muted"
                  className="flex items-center gap-1.5"
                >
                  <Icon name="lock" className="size-3.5 shrink-0" />
                  {t('variants.lockedNote')}
                </Text>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  id={id('sku')}
                  label={t('variants.sku')}
                  hint={
                    locked
                      ? t('variants.skuLocked')
                      : !skuPreview
                        ? t('variants.skuNoCode')
                        : !field.id
                          ? t('variants.skuAuto', {
                              preview: `${skuPreview}NN`,
                            })
                          : skuRebuilt
                            ? t('variants.skuRebuilt', {
                                preview: `${skuPreview}${STANDARD_SKU_NUMBER.exec(field.sku)?.[1] ?? 'NN'}`,
                              })
                            : t('variants.skuFixed')
                  }
                >
                  {/* Built by the API from collection, category, product and variant numbers */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    value={field.sku || t('variants.skuPending')}
                    aria-readonly="true"
                    className="bg-muted font-mono text-muted-foreground"
                  />
                </FormField>
                <FormField
                  id={id('price')}
                  label={t('variants.price')}
                  error={errorText(fieldErrors?.price?.message)}
                >
                  <Input
                    inputMode="decimal"
                    disabled={disabled}
                    {...register(`variants.${index}.price`)}
                  />
                </FormField>
                <FormField
                  id={id('compare-at')}
                  label={t('variants.compareAtPrice')}
                  hint={t('variants.compareAtHint')}
                  error={errorText(fieldErrors?.compareAtPrice?.message)}
                >
                  <Input
                    inputMode="decimal"
                    disabled={disabled}
                    {...register(`variants.${index}.compareAtPrice`)}
                  />
                </FormField>
                <FormField
                  id={id('stock')}
                  label={t('variants.stock')}
                  hint={
                    stockFromCrm
                      ? t('variants.stockFromCrm')
                      : t('variants.stockHint')
                  }
                  error={errorText(fieldErrors?.stock?.message)}
                >
                  <Input
                    inputMode="numeric"
                    disabled={disabled}
                    readOnly={stockFromCrm}
                    {...register(`variants.${index}.stock`)}
                  />
                </FormField>
                <FormField
                  id={id('weight')}
                  label={t('variants.weight')}
                  error={errorText(fieldErrors?.weightGrams?.message)}
                >
                  <Input
                    inputMode="numeric"
                    disabled={disabled}
                    {...register(`variants.${index}.weightGrams`)}
                  />
                </FormField>
                <FormField
                  id={id('preorder-until')}
                  label={t('variants.preorderUntil')}
                >
                  <Input
                    type="date"
                    disabled={disabled}
                    {...register(`variants.${index}.preorderUntil`)}
                  />
                </FormField>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    disabled={disabled}
                    {...register(`variants.${index}.isActive`)}
                  />
                  {t('variants.isActive')}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    disabled={disabled}
                    {...register(`variants.${index}.allowPreorder`)}
                  />
                  {t('variants.allowPreorder')}
                </label>
              </div>

              {attributes.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <Text size="xs" variant="muted">
                    {locked
                      ? t('variants.attributesLocked')
                      : t('variants.attributesHint')}
                  </Text>
                  <AttributeInputs
                    attributes={attributes}
                    path={`variants.${index}.attributes`}
                    register={register}
                    control={control}
                    idPrefix={id('attr')}
                    disabled={disabled || locked}
                    className="lg:grid-cols-3"
                  />
                </div>
              ) : null}

              {gallery.length > 0 ? (
                <Controller
                  control={control}
                  name={`variants.${index}.mediaIds`}
                  render={({ field: media }) => (
                    <fieldset className="flex flex-col gap-2">
                      <legend className="text-sm font-medium text-foreground">
                        {t('variants.images')}
                      </legend>
                      <Text size="xs" variant="muted">
                        {t('variants.imagesHint')}
                      </Text>
                      <div className="flex flex-wrap gap-2">
                        {gallery.map((item, position) => {
                          const selected = media.value.includes(item.media.id);
                          return (
                            <button
                              key={item.media.id}
                              type="button"
                              aria-pressed={selected}
                              aria-label={t('variants.image', {
                                n: position + 1,
                              })}
                              disabled={disabled}
                              onClick={() =>
                                media.onChange(
                                  selected
                                    ? media.value.filter(
                                        mediaId => mediaId !== item.media.id,
                                      )
                                    : [...media.value, item.media.id],
                                )
                              }
                              className={cn(
                                'rounded-md ring-offset-2 ring-offset-card outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                selected
                                  ? 'ring-2 ring-primary'
                                  : 'opacity-60 hover:opacity-100',
                              )}
                            >
                              <MediaThumb media={item.media} size={40} />
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                />
              ) : null}
            </div>
          </details>
        );
      })}
      <div>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || fields.length >= MAX_VARIANTS}
          onClick={() => append(newVariantValues())}
        >
          <Icon name="add" />
          {t('variants.add')}
        </Button>
      </div>
    </div>
  );
}

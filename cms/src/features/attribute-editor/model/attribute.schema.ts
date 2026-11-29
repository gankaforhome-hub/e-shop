import { z } from 'zod';

import {
  ATTRIBUTE_LEVELS,
  ATTRIBUTE_TYPES,
  ATTRIBUTE_UNITS,
  type Attribute,
  type AttributeOption,
  type ProductLocale,
} from '@/entities/product';

//INFO Mirrors backend `CreateAttributeDto` / `CreateAttributeValueDto` (modules/product/dto/attribute.dto.ts):
//INFO key camelCase ≤ 50, value key lowercase latin words joined by _ or -, swatch #rrggbb, uk text
//INFO required, texts ≤ 100. Messages are keys of `attributes.errors`.

export type AttributeErrorKey =
  | 'required'
  | 'tooLong'
  | 'invalidKey'
  | 'invalidValueKey'
  | 'invalidSwatch'
  | 'keyTaken'
  | 'valueKeyTaken'
  | 'unitNotNumber'
  | 'variantType'
  | 'inUse'
  | 'categoryInUse'
  | 'staleOrder'
  | 'forbidden'
  | 'notFound'
  | 'tooManyRequests'
  | 'serverError';

export const ATTRIBUTE_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
const VALUE_KEY_PATTERN = /^[a-z0-9]+([_-][a-z0-9]+)*$/;
const SWATCH_PATTERN = /^#[0-9a-fA-F]{6}$/;

const texts = z.object({
  uk: z.string().trim().min(1, 'required').max(100, 'tooLong'),
  /** `''` = no English text (the storefront then shows the uk one) */
  en: z.string().trim().max(100, 'tooLong'),
});

export const attributeFormSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1, 'required')
      .max(50, 'tooLong')
      .regex(ATTRIBUTE_KEY_PATTERN, 'invalidKey'),
    type: z.enum(ATTRIBUTE_TYPES),
    level: z.enum(ATTRIBUTE_LEVELS),
    /** `''` = no unit */
    unit: z.enum(['', ...ATTRIBUTE_UNITS]),
    isFilterable: z.boolean(),
    names: texts,
  })
  .superRefine((value, ctx) => {
    if (value.unit && value.type !== 'NUMBER') {
      ctx.addIssue({
        code: 'custom',
        path: ['unit'],
        message: 'unitNotNumber',
      });
    }
    if (
      value.level === 'VARIANT' &&
      value.type !== 'ENUM' &&
      value.type !== 'NUMBER'
    ) {
      ctx.addIssue({ code: 'custom', path: ['type'], message: 'variantType' });
    }
  });

export type AttributeFormInput = z.input<typeof attributeFormSchema>;
export type AttributeFormValues = z.output<typeof attributeFormSchema>;

export const valueFormSchema = z.object({
  valueKey: z
    .string()
    .trim()
    .min(1, 'required')
    .max(50, 'tooLong')
    .regex(VALUE_KEY_PATTERN, 'invalidValueKey'),
  /** `''` = no swatch */
  swatch: z.union([
    z.literal(''),
    z.string().trim().regex(SWATCH_PATTERN, 'invalidSwatch'),
  ]),
  labels: texts,
});

export type ValueFormInput = z.input<typeof valueFormSchema>;
export type ValueFormValues = z.output<typeof valueFormSchema>;

const textOf = (
  list: readonly { languageCode: ProductLocale; text: string }[] | undefined,
  locale: ProductLocale,
) => list?.find(item => item.languageCode === locale)?.text ?? '';

export function toAttributeFormValues(
  attribute?: Attribute,
): AttributeFormInput {
  return {
    key: attribute?.key ?? '',
    type: attribute?.type ?? 'ENUM',
    level: attribute?.level ?? 'PRODUCT',
    unit: ATTRIBUTE_UNITS.find(unit => unit === attribute?.unit) ?? '',
    isFilterable: attribute?.isFilterable ?? true,
    names: {
      uk: textOf(attribute?.names, 'uk'),
      en: textOf(attribute?.names, 'en'),
    },
  };
}

export function toValueFormValues(value?: AttributeOption): ValueFormInput {
  return {
    valueKey: value?.valueKey ?? '',
    swatch: value?.swatch ?? '',
    labels: {
      uk: textOf(value?.labels, 'uk'),
      en: textOf(value?.labels, 'en'),
    },
  };
}

/** uk always, en only when typed: an empty en is left out of the request. */
export const toLabels = ({ uk, en }: { uk: string; en: string }) => [
  { languageCode: 'uk', text: uk },
  ...(en ? [{ languageCode: 'en', text: en }] : []),
];

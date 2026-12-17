import { z } from 'zod';

import {
  type AdminCategory,
  type CategoryLocale,
  type ExternalCategory,
} from '@/entities/category';
import { type Media } from '@/entities/media';

//INFO Mirrors backend `CreateCategoryDto` / `CategoryTranslationDto`: slug kebab-case ≤ 100,
//INFO uk title + description required, en all-or-nothing, length limits. Messages are keys of
//INFO `categories.errors`.

export type CategoryErrorKey =
  | 'required'
  | 'tooLong'
  | 'invalidSlug'
  | 'translationIncomplete'
  | 'slugTaken'
  | 'externalTaken'
  | 'externalNotFound'
  | 'mediaNotFound'
  | 'forbidden'
  | 'notFound'
  | 'tooManyRequests'
  | 'serverError'
  | 'crmFailed'
  | 'crmOff'
  | 'invalidSkuCode'
  | 'skuCodeTaken'
  | 'skuCodeFixed'
  | 'hasProducts';

export const CATEGORY_LOCALES = [
  'uk',
  'en',
] as const satisfies readonly CategoryLocale[];

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SKU_CODE_PATTERN = /^[0-9]{2}$/;
/** A language is either left empty or has both of these. */
const REQUIRED_TEXTS = ['title', 'description'] as const;

const translationSchema = z.object({
  title: z.string().trim().max(100, 'tooLong'),
  description: z.string().trim().max(2000, 'tooLong'),
  imageAlt: z.string().trim().max(250, 'tooLong'),
  care: z.string().trim().max(2000, 'tooLong'),
  metaTitle: z.string().trim().max(120, 'tooLong'),
  metaDescription: z.string().trim().max(320, 'tooLong'),
});

export type CategoryTranslationValues = z.output<typeof translationSchema>;

export const isTranslationEmpty = (translation: CategoryTranslationValues) =>
  Object.values(translation).every(value => value === '');

const coreShape = {
  slug: z
    .string()
    .trim()
    .min(1, 'required')
    .max(100, 'tooLong')
    .regex(SLUG_PATTERN, 'invalidSlug'),
  isActive: z.boolean(),
  /** `''` = the API assigns the next free number (a new category) or keeps the saved code */
  skuCode: z
    .string()
    .trim()
    .refine(
      value => value === '' || SKU_CODE_PATTERN.test(value),
      'invalidSkuCode',
    ),
  /** `''` = not linked to a CRM category */
  externalCategoryId: z.string(),
  translations: z.object({ uk: translationSchema, en: translationSchema }),
};

type CoreValues = {
  translations: Record<CategoryLocale, CategoryTranslationValues>;
};

function refineCategory({ translations }: CoreValues, ctx: z.RefinementCtx) {
  for (const locale of CATEGORY_LOCALES) {
    const translation = translations[locale];
    // uk is the storefront's fallback, so it is always required; en may stay empty
    if (locale !== 'uk' && isTranslationEmpty(translation)) {
      continue;
    }
    for (const field of REQUIRED_TEXTS) {
      if (!translation[field]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['translations', locale, field],
          message: locale === 'uk' ? 'required' : 'translationIncomplete',
        });
      }
    }
  }
}

// The form keeps the whole media object for the preview; only its id is sent
const mediaValue = z.custom<Media>(
  value => typeof value === 'object' && value !== null && 'id' in value,
);

/** Client form: the image as `Media`. */
export const categoryFormSchema = z
  .object({ ...coreShape, image: mediaValue.nullable() })
  .superRefine(refineCategory);

/** What the Server Actions accept and check again: the image as an id. */
export const categoryInputSchema = z
  .object({
    ...coreShape,
    externalCategoryId: z.union([z.literal(''), z.string().uuid()]),
    imageId: z.string().uuid().nullable(),
  })
  .superRefine(refineCategory);

export type CategoryFormInput = z.input<typeof categoryFormSchema>;
export type CategoryFormValues = z.output<typeof categoryFormSchema>;
export type CategoryInput = z.input<typeof categoryInputSchema>;

const emptyTranslation: CategoryTranslationValues = {
  title: '',
  description: '',
  imageAlt: '',
  care: '',
  metaTitle: '',
  metaDescription: '',
};

/**
 * Form values of an existing category, or of a new one; a new one made from a CRM category
 * is linked to it and takes its name as the uk title.
 */
export function toFormValues(
  category?: AdminCategory,
  fromExternal?: ExternalCategory,
): CategoryFormInput {
  const translationOf = (locale: CategoryLocale): CategoryTranslationValues => {
    const row = category?.translations.find(
      item => item.languageCode === locale,
    );
    if (row) {
      return {
        title: row.title,
        description: row.description,
        imageAlt: row.imageAlt ?? '',
        care: row.care ?? '',
        metaTitle: row.metaTitle ?? '',
        metaDescription: row.metaDescription ?? '',
      };
    }
    return locale === 'uk' && fromExternal
      ? { ...emptyTranslation, title: fromExternal.name.slice(0, 100) }
      : emptyTranslation;
  };

  return {
    // A new one gets its proposal in the form (it knows the taken slugs)
    slug: category?.slug ?? '',
    isActive: category?.isActive ?? false,
    skuCode: category?.skuCode ?? '',
    externalCategoryId: category?.external?.id ?? fromExternal?.id ?? '',
    image: category?.image ?? null,
    translations: { uk: translationOf('uk'), en: translationOf('en') },
  };
}

/** Validated form values → Server Action input. */
export const toCategoryInput = ({
  image,
  ...values
}: CategoryFormValues): CategoryInput => ({
  ...values,
  imageId: image?.id ?? null,
});

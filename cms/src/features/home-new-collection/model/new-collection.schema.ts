import { z } from 'zod';

import { type BannerLocale } from '@/entities/banner';
import { type HomeNewCollection } from '@/entities/home';
import { type Media } from '@/entities/media';

//INFO Mirrors backend `HomeNewCollectionDto`: subtitle ≤ 120, teaser ≤ 60; a shown block needs a
//INFO collection, both photos and a subtitle in every language. Messages are keys of `home.newCollection.errors`.

export type NewCollectionErrorKey =
  | 'tooLong'
  | 'collectionRequired'
  | 'imageRequired'
  | 'subtitleRequired'
  | 'collectionNotFound'
  | 'mediaNotFound'
  | 'incomplete'
  | 'notFound'
  | 'forbidden'
  | 'tooManyRequests'
  | 'serverError';

export const NEW_COLLECTION_LOCALES = [
  'uk',
  'en',
] as const satisfies readonly BannerLocale[];

const textSchema = z.object({
  subtitle: z.string().trim().max(120, 'tooLong'),
  teaser: z.string().trim().max(60, 'tooLong'),
});

type TextValues = z.output<typeof textSchema>;

// The form keeps the whole media object for the preview; only its id is sent
const mediaValue = z.custom<Media>(
  value => typeof value === 'object' && value !== null && 'id' in value,
);

export const newCollectionFormSchema = z
  .object({
    /** `''` = none chosen */
    collectionId: z.string(),
    leftImage: mediaValue.nullable(),
    rightImage: mediaValue.nullable(),
    /** `YYYY-MM-DD`, `''` = no date */
    releaseDate: z.string(),
    isActive: z.boolean(),
    translations: z.object({ uk: textSchema, en: textSchema }),
  })
  .superRefine((values, ctx) => {
    // A draft may be incomplete; only a shown block needs everything
    if (!values.isActive) {
      return;
    }
    const issue = (path: string[], message: NewCollectionErrorKey) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if (!values.collectionId) {
      issue(['collectionId'], 'collectionRequired');
    }
    if (!values.leftImage) {
      issue(['leftImage'], 'imageRequired');
    }
    if (!values.rightImage) {
      issue(['rightImage'], 'imageRequired');
    }
    for (const locale of NEW_COLLECTION_LOCALES) {
      if (!values.translations[locale].subtitle) {
        issue(['translations', locale, 'subtitle'], 'subtitleRequired');
      }
    }
  });

export type NewCollectionFormInput = z.input<typeof newCollectionFormSchema>;
export type NewCollectionFormValues = z.output<typeof newCollectionFormSchema>;

/** What the Server Action sends: `HomeNewCollectionDto`. */
export const newCollectionInputSchema = z.object({
  collectionId: z.string().uuid().nullable(),
  leftImageId: z.string().uuid().nullable(),
  rightImageId: z.string().uuid().nullable(),
  releaseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  isActive: z.boolean(),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(NEW_COLLECTION_LOCALES),
        subtitle: z.string().max(120).nullable(),
        teaser: z.string().max(60).nullable(),
      }),
    )
    .max(NEW_COLLECTION_LOCALES.length),
});

export type NewCollectionInput = z.input<typeof newCollectionInputSchema>;

/** Form values of a saved entry, or of a new (empty) one. */
export function toNewCollectionFormValues(
  entry?: HomeNewCollection,
): NewCollectionFormInput {
  const textOf = (locale: BannerLocale): TextValues => {
    const row = entry?.translations.find(item => item.languageCode === locale);
    return {
      subtitle: row?.subtitle ?? '',
      teaser: row?.teaser ?? '',
    };
  };

  return {
    collectionId: entry?.collection?.id ?? '',
    leftImage: entry?.leftImage ?? null,
    rightImage: entry?.rightImage ?? null,
    releaseDate: entry?.releaseDate ?? '',
    isActive: entry?.isActive ?? false,
    translations: { uk: textOf('uk'), en: textOf('en') },
  };
}

/** Validated form values → request body; empty texts become null. */
export function toNewCollectionInput(
  values: NewCollectionFormValues,
): NewCollectionInput {
  return {
    collectionId: values.collectionId || null,
    leftImageId: values.leftImage?.id ?? null,
    rightImageId: values.rightImage?.id ?? null,
    releaseDate: values.releaseDate || null,
    isActive: values.isActive,
    translations: NEW_COLLECTION_LOCALES.map(languageCode => {
      const { subtitle, teaser } = values.translations[languageCode];
      return {
        languageCode,
        subtitle: subtitle || null,
        teaser: teaser || null,
      };
    }),
  };
}

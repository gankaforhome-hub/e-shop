'use client';

import { useState, useTransition } from 'react';

import { type UseFormGetValues, type UseFormSetValue } from 'react-hook-form';

import { translateTextsAction } from '../api/translate-action';
import { type ProductFormInput } from '../model/product.schema';

export type TranslateNote = 'done' | 'nothing' | 'quota' | 'off' | 'failed';

interface UseTranslateFromUkOptions {
  getValues: UseFormGetValues<ProductFormInput>;
  setValue: UseFormSetValue<ProductFormInput>;
  /** After the English title changed: a new product's slug follows it */
  onTranslated: () => void;
}

/**
 * "Translate from Ukrainian" on the English tab. Fills only the empty English fields (texts and
 * the "Details" rows when there are none), so nothing an editor wrote is overwritten; the result
 * is a draft in the form until saved.
 */
export function useTranslateFromUk({
  getValues,
  setValue,
  onTranslated,
}: UseTranslateFromUkOptions) {
  const [translating, startTranslating] = useTransition();
  const [note, setNote] = useState<TranslateNote | null>(null);

  const translate = () => {
    const uk = getValues('translations.uk');
    const en = getValues('translations.en');
    const textKeys = (
      ['title', 'description', 'care', 'metaTitle', 'metaDescription'] as const
    ).filter(key => uk[key].trim() && !en[key].trim());
    const ukRows = uk.characteristics.filter(row => row.name || row.value);
    const withRows =
      ukRows.length > 0 &&
      !en.characteristics.some(row => row.name || row.value);
    if (textKeys.length === 0 && !withRows) {
      setNote('nothing');
      return;
    }
    const texts = [
      ...textKeys.map(key => uk[key]),
      ...(withRows ? ukRows.flatMap(row => [row.name, row.value]) : []),
    ];
    setNote(null);
    startTranslating(async () => {
      const result = await translateTextsAction(texts);
      if (!result.ok) {
        setNote(result.error);
        return;
      }
      const options = { shouldDirty: true, shouldValidate: true };
      textKeys.forEach((key, index) =>
        setValue(`translations.en.${key}`, result.texts[index] ?? '', options),
      );
      if (withRows) {
        const offset = textKeys.length;
        setValue(
          'translations.en.characteristics',
          ukRows.map((row, index) => ({
            ...(row.key && { key: row.key }),
            name: result.texts[offset + index * 2] ?? '',
            value: result.texts[offset + index * 2 + 1] ?? '',
          })),
          options,
        );
      }
      onTranslated();
      setNote('done');
    });
  };

  return { translate, translating, note };
}

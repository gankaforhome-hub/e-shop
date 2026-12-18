'use client';

import { type ComponentType, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useLocale, useTranslations } from 'next-intl';

import {
  type BannerLinkTarget,
  type BannerLocale,
  getLinkTargetTitle,
} from '@/entities/banner';
import { type HomeNewCollection } from '@/entities/home';
import { type Media } from '@/entities/media';
import { applyFieldErrors } from '@/shared/lib/form';
import { useLeaveWarning } from '@/shared/lib/use-leave-warning';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Heading } from '@/shared/ui/heading';
import { Input } from '@/shared/ui/input';
import { findLocaleWithErrors, LocaleTabs } from '@/shared/ui/locale-tabs';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import { DeleteNewCollectionButton } from './delete-new-collection-button';
import {
  createNewCollectionAction,
  updateNewCollectionAction,
} from '../api/new-collection-actions';
import {
  NEW_COLLECTION_LOCALES,
  type NewCollectionErrorKey,
  newCollectionFormSchema,
  type NewCollectionFormInput,
  type NewCollectionFormValues,
  toNewCollectionFormValues,
  toNewCollectionInput,
} from '../model/new-collection.schema';

/** The image picker the page plugs in (`MediaField` of `features/upload-media`). */
export interface NewCollectionImageFieldProps {
  label: string;
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: '1/1';
  disabled?: boolean;
}

export interface NewCollectionFormProps {
  /** Absent: a new entry. */
  entry?: HomeNewCollection;
  /** Collections to pick from (the banners' link targets) */
  collections: BannerLinkTarget[];
  ImageField: ComponentType<NewCollectionImageFieldProps>;
}

const IMAGE_FIELDS = ['leftImage', 'rightImage'] as const;

export function NewCollectionForm({
  entry,
  collections,
  ImageField,
}: NewCollectionFormProps) {
  const t = useTranslations('home.newCollection');
  const uiLocale = useLocale();
  const [locale, setLocale] = useState<BannerLocale>('uk');
  const [formError, setFormError] = useState<NewCollectionErrorKey | null>(
    null,
  );
  const [live, setLive] = useState(entry?.live ?? false);
  const [saved, setSaved] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NewCollectionFormInput, unknown, NewCollectionFormValues>({
    resolver: zodResolver(newCollectionFormSchema),
    defaultValues: toNewCollectionFormValues(entry),
    mode: 'onTouched',
  });
  const collectionId = useWatch({ control, name: 'collectionId' });
  const collection = collections.find(item => item.id === collectionId);
  useLeaveWarning(isDirty);

  const errorText = (message?: string) =>
    message ? t(`errors.${message as NewCollectionErrorKey}`) : undefined;

  const onSubmit = handleSubmit(
    async values => {
      setFormError(null);
      setSaved(false);
      const input = toNewCollectionInput(values);
      // A new entry: on success the action opens its editor and does not return
      const result = entry
        ? await updateNewCollectionAction(entry.id, input)
        : await createNewCollectionAction(input);

      if (result.ok) {
        reset(toNewCollectionFormValues(result.entry));
        setLive(result.entry.live);
        setSaved(true);
        return;
      }
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.formError ?? null);
    },
    // Hidden language fields can't take focus: show the language that has the error
    invalid => {
      const failed = findLocaleWithErrors(
        NEW_COLLECTION_LOCALES,
        invalid.translations,
      );
      if (failed) {
        setLocale(failed);
      }
    },
  );

  const fieldId = (name: string) => `new-collection-${name}`;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
      <div className="flex flex-col gap-6">
        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('collectionTitle')}
          </Heading>
          <FormField
            id={fieldId('collection')}
            label={t('collection')}
            hint={t('collectionHint')}
            error={errorText(errors.collectionId?.message)}
          >
            <Select {...register('collectionId')}>
              <option value="">{t('chooseCollection')}</option>
              {collections.map(item => (
                <option key={item.id} value={item.id}>
                  {getLinkTargetTitle(item, uiLocale)}
                  {item.isActive ? '' : ` (${t('hiddenCollection')})`}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            id={fieldId('release-date')}
            label={t('releaseDate')}
            hint={t('releaseDateHint')}
          >
            <Input type="date" {...register('releaseDate')} />
          </FormField>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Heading headingLevel="h2" variant="card">
              {t('texts')}
            </Heading>
            <LocaleTabs
              locales={NEW_COLLECTION_LOCALES}
              value={locale}
              onChange={setLocale}
              labelOf={item => t(`locales.${item}`)}
              hasError={item => Boolean(errors.translations?.[item])}
              label={t('language')}
            />
          </div>
          {NEW_COLLECTION_LOCALES.map(item => {
            const fieldErrors = errors.translations?.[item];
            const id = (name: string) => fieldId(`${item}-${name}`);

            return (
              <div
                key={item}
                hidden={locale !== item}
                lang={item}
                className="flex flex-col gap-4"
              >
                <FormField
                  id={id('subtitle')}
                  label={t('subtitle')}
                  hint={t('subtitleHint')}
                  error={errorText(fieldErrors?.subtitle?.message)}
                >
                  <Input
                    maxLength={120}
                    {...register(`translations.${item}.subtitle`)}
                  />
                </FormField>
                <FormField
                  id={id('teaser')}
                  label={t('teaser')}
                  hint={
                    collection
                      ? t('teaserHintWith', {
                          title: getLinkTargetTitle(collection, item),
                        })
                      : t('teaserHint')
                  }
                  error={errorText(fieldErrors?.teaser?.message)}
                >
                  <Input
                    maxLength={60}
                    {...register(`translations.${item}.teaser`)}
                  />
                </FormField>
              </div>
            );
          })}
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('images')}
          </Heading>
          <Text size="xs" variant="muted">
            {t('imagesHint')}
          </Text>
          {IMAGE_FIELDS.map(name => (
            <div key={name} className="flex flex-col gap-2">
              <Controller
                control={control}
                name={name}
                render={({ field }) => (
                  <ImageField
                    label={t(name)}
                    aspect="1/1"
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isSubmitting}
                  />
                )}
              />
              {errors[name] ? (
                <Text role="alert" size="xs" variant="destructive">
                  {errorText(errors[name].message)}
                </Text>
              ) : null}
            </div>
          ))}
        </Card>

        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('display')}
          </Heading>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              {...register('isActive')}
            />
            <span className="flex flex-col gap-0.5">
              <Text as="span" size="sm" weight="medium">
                {t('isActive')}
              </Text>
              <Text as="span" size="xs" variant="muted">
                {t('isActiveHint')}
              </Text>
            </span>
          </label>
          {entry ? (
            <Text role="status" size="sm" variant="muted">
              {t(live ? 'live' : entry.isActive ? 'chosenNotLive' : 'draft')}
            </Text>
          ) : null}
        </Card>
      </div>

      <div
        className={cn(
          'flex flex-wrap items-center gap-3 border-t border-border pt-6 xl:col-span-2',
          entry ? 'justify-between' : 'justify-end',
        )}
      >
        {entry ? <DeleteNewCollectionButton id={entry.id} /> : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {formError ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${formError}`)}
            </Text>
          ) : null}
          {saved && !isDirty ? (
            <Text role="status" size="sm" variant="muted">
              {t('saved')}
            </Text>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('saving') : entry ? t('save') : t('create')}
          </Button>
        </div>
      </div>
    </form>
  );
}

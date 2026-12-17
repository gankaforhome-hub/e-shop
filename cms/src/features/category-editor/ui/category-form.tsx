'use client';

import { type ComponentType, useState, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import {
  getCategoryTitle,
  type AdminCategory,
  type CategoryLocale,
  type ExternalCategory,
} from '@/entities/category';
import { type Media } from '@/entities/media';
import { useRouter } from '@/shared/i18n/navigation';
import {
  freeSlug,
  hasSameTitle,
  proposeSlug,
  toSlug,
  type SlugSibling,
} from '@/shared/lib/slug';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Heading } from '@/shared/ui/heading';
import { Input } from '@/shared/ui/input';
import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';
import { Select } from '@/shared/ui/select';
import { SlugField } from '@/shared/ui/slug-field';
import { Text } from '@/shared/ui/text';
import { Textarea } from '@/shared/ui/textarea';

import { DeleteCategoryButton } from './delete-category-button';
import {
  createCategoryAction,
  pushCategoryToCrmAction,
  updateCategoryAction,
  type CategoryErrorField,
} from '../api/category-actions';
import {
  CATEGORY_LOCALES,
  categoryFormSchema,
  toCategoryInput,
  toFormValues,
  type CategoryErrorKey,
  type CategoryFormInput,
  type CategoryFormValues,
} from '../model/category.schema';

/** The image picker the page plugs in (`MediaField` of `features/upload-media`). */
export interface CategoryImageFieldProps {
  label: string;
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: '570/585' | '16/9';
  disabled?: boolean;
}

export interface CategoryFormProps {
  /** Absent: a new category. */
  category?: AdminCategory;
  /** The other categorys: a free slug proposal and the repeated-title warning. */
  siblings: SlugSibling[];
  /** A new category made from this CRM category (linked, its name as the uk title). */
  fromExternal?: ExternalCategory;
  /** CRM categories; `null` = no CRM configured. */
  externalCategories: ExternalCategory[] | null;
  ImageField: ComponentType<CategoryImageFieldProps>;
}

const SERVER_FIELDS: readonly CategoryErrorField[] = [
  'slug',
  'externalCategoryId',
  'skuCode',
];

export function CategoryForm({
  category,
  siblings,
  fromExternal,
  externalCategories,
  ImageField,
}: CategoryFormProps) {
  const t = useTranslations('categories');
  const [locale, setLocale] = useState<CategoryLocale>('uk');
  const [formError, setFormError] = useState<CategoryErrorKey | null>(null);
  const [saved, setSaved] = useState(false);
  const [pushing, startPush] = useTransition();
  const router = useRouter();
  // A new category (also one made from a CRM category) starts with a proposed slug
  const initialValues = () => {
    const values = toFormValues(category, fromExternal);
    return category
      ? values
      : {
          ...values,
          slug: proposeSlug(
            {
              uk: values.translations.uk.title,
              en: values.translations.en.title,
            },
            siblings,
          ),
        };
  };
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    getFieldState,
    formState: { errors, isSubmitting, isDirty, defaultValues },
  } = useForm<CategoryFormInput, unknown, CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: initialValues(),
    mode: 'onTouched',
  });

  // A new category's slug follows its titles until it is typed by hand
  const [slugEdited, setSlugEdited] = useState(Boolean(category));
  const [slug, translations] = useWatch({
    control,
    name: ['slug', 'translations'],
  });
  const savedSlug = defaultValues?.slug ?? '';
  const syncSlug = () => {
    if (slugEdited) {
      return;
    }
    setValue(
      'slug',
      proposeSlug(
        {
          uk: getValues('translations.uk.title'),
          en: getValues('translations.en.title'),
        },
        siblings,
      ),
      {
        shouldDirty: true,
        shouldValidate: Boolean(getFieldState('slug').error),
      },
    );
  };
  const slugChanged = Boolean(category && savedSlug && slug !== savedSlug);
  const slugHint = slugChanged
    ? t('form.slugRedirect', { slug: savedSlug })
    : !category
      ? t(slugEdited ? 'form.slugHint' : 'form.slugAuto')
      : undefined;
  const setSlug = (value: string) =>
    setValue('slug', value, { shouldDirty: true, shouldValidate: true });
  const externalId = useWatch({ control, name: 'externalCategoryId' });

  // Free CRM categories plus this category's own (also when it went missing)
  const externalOptions = (externalCategories ?? []).filter(
    item => !item.category || item.category.id === category?.id,
  );
  const selectedExternal =
    externalOptions.find(item => item.id === externalId) ??
    (category?.external?.id === externalId ? category.external : undefined);

  const errorText = (message?: string) =>
    message ? t(`errors.${message as CategoryErrorKey}`) : undefined;

  const onSubmit = handleSubmit(
    async values => {
      setFormError(null);
      setSaved(false);
      const input = toCategoryInput(values);
      // A new category: on success the action opens its editor and does not return
      const result = category
        ? await updateCategoryAction(category.id, input)
        : await createCategoryAction(input);

      if (result.ok) {
        reset(toFormValues(result.category));
        setSaved(true);
        // Saving may have linked it to the CRM: reload the CRM list and the link
        router.refresh();
        return;
      }
      SERVER_FIELDS.forEach(field => {
        const message = result.fieldErrors?.[field];
        if (message) {
          setError(field, { message }, { shouldFocus: true });
        }
      });
      setFormError(result.formError ?? null);
    },
    // Hidden language fields can't take focus: show the language that has the error
    invalid => {
      const failed = CATEGORY_LOCALES.find(
        item => invalid.translations?.[item],
      );
      if (failed) {
        setLocale(failed);
      }
    },
  );

  const fieldId = (name: string) => `category-${name}`;

  // CRM state of the saved category (the CMS is the source, the CRM follows)
  const savedUkTitle = category ? getCategoryTitle(category) : '';
  const crmPending = Boolean(
    category && externalCategories !== null && !category.external,
  );
  const crmRenamed =
    category?.external &&
    !category.external.missingAt &&
    category.external.name !== savedUkTitle
      ? category.external.name
      : null;
  const pushToCrm = () => {
    if (!category) {
      return;
    }
    setFormError(null);
    setSaved(false);
    startPush(async () => {
      const result = await pushCategoryToCrmAction(category.id);
      if (result.ok) {
        reset(toFormValues(result.category));
        router.refresh();
        return;
      }
      setFormError(result.formError ?? 'serverError');
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
      <div className="flex flex-col gap-6">
        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('form.main')}
          </Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SlugField
                id={fieldId('slug')}
                value={slug}
                pathPrefix="/products?category="
                saved={Boolean(category)}
                hint={slugHint}
                error={errorText(errors.slug?.message)}
                input={register('slug', {
                  // A cleared slug follows the titles again
                  onChange: event => {
                    if (!category) {
                      setSlugEdited(event.target.value !== '');
                    }
                  },
                })}
                generators={CATEGORY_LOCALES.map(item => ({
                  label: t(`form.slugFrom.${item}`),
                  disabled: !translations[item].title.trim(),
                  onClick: () => {
                    setSlugEdited(true);
                    setSlug(
                      freeSlug(toSlug(translations[item].title), siblings),
                    );
                  },
                }))}
                {...(slugChanged && { onRevert: () => setSlug(savedSlug) })}
                texts={{
                  label: t('form.address'),
                  empty: t('form.addressEmpty'),
                  change: t('form.addressChange'),
                  confirmTitle: t('form.addressConfirmTitle'),
                  confirmDescription: t('form.addressConfirmDescription'),
                  confirm: t('form.addressConfirm'),
                  cancel: t('form.addressCancel'),
                  revert: t('form.addressRevert'),
                }}
              />
            </div>
            <FormField
              id={fieldId('external')}
              label={t('form.external')}
              hint={
                externalCategories === null
                  ? t('form.externalOff')
                  : t('form.externalHint')
              }
              error={errorText(errors.externalCategoryId?.message)}
            >
              <Select
                disabled={externalCategories === null}
                {...register('externalCategoryId')}
              >
                <option value="">{t('form.externalNone')}</option>
                {/* A missing CRM category stays selectable for the category it already feeds */}
                {category?.external &&
                !externalOptions.some(
                  item => item.id === category.external?.id,
                ) ? (
                  <option value={category.external.id}>
                    {category.external.name}
                  </option>
                ) : null}
                {externalOptions.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.missingAt
                      ? ` — ${t('form.externalMissingShort')}`
                      : ''}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField
            id={fieldId('sku-code')}
            label={t('form.skuCode')}
            hint={
              category && category.productCount > 0
                ? t('form.skuCodeFixed', { count: category.productCount })
                : t(category ? 'form.skuCodeHint' : 'form.skuCodeNewHint')
            }
            error={errorText(errors.skuCode?.message)}
          >
            <Input
              maxLength={2}
              inputMode="numeric"
              placeholder={t('form.skuCodeAuto')}
              className="w-24 font-mono"
              readOnly={Boolean(category && category.productCount > 0)}
              {...register('skuCode')}
            />
          </FormField>
          {selectedExternal?.missingAt ? (
            <Text role="status" size="sm" variant="destructive">
              {t('form.externalMissing', { name: selectedExternal.name })}
            </Text>
          ) : null}
          {crmPending && category ? (
            <div className="flex flex-wrap items-center gap-3">
              <Text role="status" size="sm" variant="muted">
                {t(
                  category.isActive
                    ? 'form.externalPending'
                    : 'form.externalPendingInactive',
                )}
              </Text>
              <Button
                type="button"
                variant="link"
                size="inline"
                disabled={pushing || isSubmitting || isDirty}
                onClick={pushToCrm}
              >
                {pushing ? t('form.externalPushing') : t('form.externalPush')}
              </Button>
            </div>
          ) : null}
          {crmRenamed ? (
            <Text size="sm" variant="muted">
              {t('form.externalRename', { name: crmRenamed })}
            </Text>
          ) : null}
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              {...register('isActive')}
            />
            <span className="flex flex-col gap-0.5">
              <Text as="span" size="sm" weight="medium">
                {t('form.isActive')}
              </Text>
              <Text as="span" size="xs" variant="muted">
                {t('form.isActiveHint')}
              </Text>
            </span>
          </label>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Heading headingLevel="h2" variant="card">
              {t('form.texts')}
            </Heading>
            <Segmented aria-label={t('form.language')}>
              {CATEGORY_LOCALES.map(item => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={locale === item}
                  onClick={() => setLocale(item)}
                  className={segmentedItemVariants({ active: locale === item })}
                >
                  {t(`form.locales.${item}`)}
                  {errors.translations?.[item] ? (
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-destructive"
                    />
                  ) : null}
                </button>
              ))}
            </Segmented>
          </div>
          <Text size="xs" variant="muted">
            {t(locale === 'uk' ? 'form.ukHint' : 'form.enHint')}
          </Text>

          {CATEGORY_LOCALES.map(item => {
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
                  id={id('title')}
                  label={t('form.title')}
                  hint={
                    hasSameTitle(translations[item].title, item, siblings)
                      ? t('form.titleTaken')
                      : undefined
                  }
                  error={errorText(fieldErrors?.title?.message)}
                >
                  <Input
                    maxLength={100}
                    {...register(`translations.${item}.title`, {
                      onChange: syncSlug,
                    })}
                  />
                </FormField>
                <FormField
                  id={id('description')}
                  label={t('form.description')}
                  hint={t('form.descriptionHint')}
                  error={errorText(fieldErrors?.description?.message)}
                >
                  <Textarea
                    rows={3}
                    {...register(`translations.${item}.description`)}
                  />
                </FormField>
                <FormField
                  id={id('image-alt')}
                  label={t('form.imageAlt')}
                  hint={t('form.imageAltHint')}
                  error={errorText(fieldErrors?.imageAlt?.message)}
                >
                  <Input
                    maxLength={250}
                    {...register(`translations.${item}.imageAlt`)}
                  />
                </FormField>
                <FormField
                  id={id('care')}
                  label={t('form.care')}
                  hint={t('form.careHint')}
                  error={errorText(fieldErrors?.care?.message)}
                >
                  <Textarea
                    rows={3}
                    maxLength={2000}
                    {...register(`translations.${item}.care`)}
                  />
                </FormField>
                <FormField
                  id={id('meta-title')}
                  label={t('form.metaTitle')}
                  hint={t('form.metaTitleHint')}
                  error={errorText(fieldErrors?.metaTitle?.message)}
                >
                  <Input
                    maxLength={120}
                    {...register(`translations.${item}.metaTitle`)}
                  />
                </FormField>
                <FormField
                  id={id('meta-description')}
                  label={t('form.metaDescription')}
                  hint={t('form.metaDescriptionHint')}
                  error={errorText(fieldErrors?.metaDescription?.message)}
                >
                  <Textarea
                    rows={2}
                    maxLength={320}
                    {...register(`translations.${item}.metaDescription`)}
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
            {t('form.image')}
          </Heading>
          <Controller
            control={control}
            name="image"
            render={({ field }) => (
              <ImageField
                label={t('form.imageLabel')}
                aspect="570/585"
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
        </Card>
      </div>

      <div
        className={cn(
          'flex flex-wrap items-center gap-3 border-t border-border pt-6 xl:col-span-2',
          category ? 'justify-between' : 'justify-end',
        )}
      >
        {category ? (
          <DeleteCategoryButton
            id={category.id}
            title={getCategoryTitle(category)}
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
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
              : category
                ? t('form.save')
                : t('form.create')}
          </Button>
        </div>
      </div>
    </form>
  );
}

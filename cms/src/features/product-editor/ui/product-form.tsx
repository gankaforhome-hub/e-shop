'use client';

import { type ComponentType, useState, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useLocale, useTranslations } from 'next-intl';

import { getCategoryTitle, type AdminCategory } from '@/entities/category';
import {
  getCollectionTitle,
  type AdminCollection,
} from '@/entities/collection';
import {
  getMediaThumbnail,
  getProductTitle,
  pickText,
  PRODUCT_BADGES,
  PRODUCT_STATUSES,
  type AdminProduct,
  type AdminProductListItem,
  type Attribute,
  type ProductLocale,
} from '@/entities/product';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { freeSlug, proposeSlug, toSlug } from '@/shared/lib/slug';
import { useLeaveWarning } from '@/shared/lib/use-leave-warning';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { ItemPicker, type ItemPickerOption } from '@/shared/ui/item-picker';
import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';
import { Select } from '@/shared/ui/select';
import { SlugField } from '@/shared/ui/slug-field';
import { Text } from '@/shared/ui/text';
import { Textarea } from '@/shared/ui/textarea';

import { AttributeInputs } from './attribute-inputs';
import { CharacteristicsField } from './characteristics-field';
import { DeleteProductButton } from './delete-product-button';
import { GalleryField, type ProductImageFieldProps } from './gallery-field';
import { VariantsEditor } from './variants-editor';
import {
  createProductAction,
  updateProductAction,
  type ProductActionFailure,
} from '../api/product-actions';
import { translateTextsAction } from '../api/translate-action';
import {
  getCategoryAttributes,
  PRODUCT_LOCALES,
  PRODUCT_RECOMMENDATION_LIMIT,
  productFormSchema,
  toFormValues,
  toProductRequest,
  type ProductErrorKey,
  type ProductFormInput,
  type ProductFormValues,
} from '../model/product.schema';

export interface ProductFormProps {
  /** Absent: a new product. */
  product?: AdminProduct;
  categories: AdminCategory[];
  collections: AdminCollection[];
  /** The attribute dictionary (`GET /admin/attributes`) */
  attributes: Attribute[];
  /** A CRM is connected: stock comes from it and is read-only here */
  crmConnected: boolean;
  /** The machine translation set up in the API: the English texts get "Translate from Ukrainian" */
  translator?: 'azure' | 'deepl' | null;
  /** Every product (`GET /admin/products/order`): the choice for "You may also like" */
  products: AdminProductListItem[];
  ImageField: ComponentType<ProductImageFieldProps>;
}

type FormFailure = Omit<ProductActionFailure, 'ok' | 'fieldErrors'>;

export function ProductForm({
  product,
  categories,
  collections,
  attributes,
  crmConnected,
  translator = null,
  products,
  ImageField,
}: ProductFormProps) {
  const t = useTranslations('products');
  const sortableTexts = useSortableTexts();
  // Archived products are offered no more (an already chosen one stays visible to be removed);
  // the product itself can't recommend itself
  const recommendationOptions: ItemPickerOption[] = products
    .filter(
      item =>
        item.id !== product?.id &&
        (item.status !== 'ARCHIVED' ||
          !!product?.recommendedIds.includes(item.id)),
    )
    .map(item => ({
      id: item.id,
      title: item.title ?? item.slug,
      subtitle: item.skus[0],
      imageUrl: getMediaThumbnail(item.image)?.publicUrl,
      // What gets added: stock state and whether the site shows it at all
      note: [
        t(`form.availability.${item.availability}`),
        (item.status !== 'PUBLISHED' || !item.showOnSite) &&
          t('form.recommendationsHidden'),
      ]
        .filter(Boolean)
        .join(' · '),
    }));
  const pageLocale = useLocale();
  const router = useRouter();
  const [locale, setLocale] = useState<ProductLocale>('uk');
  const [failure, setFailure] = useState<FormFailure | null>(null);
  // When the last save went through (shown until the next change)
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [translating, startTranslating] = useTransition();
  const [translateNote, setTranslateNote] = useState<
    'done' | 'nothing' | 'quota' | 'off' | 'failed' | null
  >(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    formState: {
      errors,
      isSubmitting,
      isDirty,
      isSubmitted,
      isValid,
      defaultValues,
    },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toFormValues(product),
    mode: 'onTouched',
  });
  // A long form: leaving with unsaved edits asks first
  useLeaveWarning(isDirty && !isSubmitting);

  const [
    slug,
    translations,
    categoryId,
    collectionId,
    media,
    ownValues,
    status,
    showOnSite,
  ] = useWatch({
    control,
    name: [
      'slug',
      'translations',
      'categoryId',
      'collectionId',
      'media',
      'attributes',
      'status',
      'showOnSite',
    ],
  });

  // A new product's slug follows its titles until it is typed by hand (no siblings: the API
  // refuses a taken slug and the field shows it)
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const savedSlug = defaultValues?.slug ?? '';
  const syncSlug = () => {
    if (!slugEdited) {
      setValue(
        'slug',
        proposeSlug(
          {
            uk: getValues('translations.uk.title'),
            en: getValues('translations.en.title'),
          },
          [],
        ),
        { shouldDirty: true },
      );
    }
  };
  const setSlug = (value: string) =>
    setValue('slug', value, { shouldDirty: true, shouldValidate: true });
  const slugChanged = Boolean(product && savedSlug && slug !== savedSlug);

  const categoryAttributes = getCategoryAttributes(attributes, categoryId);
  const productAttributes = categoryAttributes.filter(
    a => a.level === 'PRODUCT',
  );
  const variantAttributes = categoryAttributes.filter(
    a => a.level === 'VARIANT',
  );
  // Filled attributes the chosen category doesn't have: dropped on save
  const ownKeys = new Set(categoryAttributes.map(a => a.key));
  const droppedAttributes = attributes.filter(
    a =>
      !ownKeys.has(a.key) &&
      [
        ownValues?.[a.key],
        ...(getValues('variants') ?? []).map(v => v.attributes?.[a.key]),
      ].some(value =>
        Array.isArray(value) ? value.length > 0 : Boolean(value),
      ),
  );

  const category = categories.find(c => c.id === categoryId);
  const categoryCare = (item: ProductLocale) =>
    category?.translations.find(row => row.languageCode === item)?.care ?? null;
  const collection = collections.find(c => c.id === collectionId);
  // The start of a proposed SKU; the number of a product that moves to another collection is new
  const skuPreview =
    category?.skuCode && collection
      ? [
          collection.skuPrefix,
          category.skuCode,
          product && product.collection.id === collectionId
            ? String(product.skuSequence).padStart(3, '0')
            : '???',
          '',
        ].join('-')
      : null;

  // Fills only the empty English fields, so nothing an editor wrote is overwritten; the result is
  // a draft in the form until saved
  const translateFromUk = () => {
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
      setTranslateNote('nothing');
      return;
    }
    const texts = [
      ...textKeys.map(key => uk[key]),
      ...(withRows ? ukRows.flatMap(row => [row.name, row.value]) : []),
    ];
    setTranslateNote(null);
    startTranslating(async () => {
      const result = await translateTextsAction(texts);
      if (!result.ok) {
        setTranslateNote(result.error);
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
      syncSlug();
      setTranslateNote('done');
    });
  };

  const errorText = (message?: string) =>
    message
      ? t(`errors.${message as ProductErrorKey}`, { detail: '' })
      : undefined;

  const onSubmit = handleSubmit(
    async values => {
      setFailure(null);
      setSavedAt(null);
      const input = toProductRequest(values, attributes);
      // A new product: on success the action opens its editor and does not return
      const result = product
        ? await updateProductAction(product.id, input)
        : await createProductAction(input);

      if (result.ok) {
        reset(toFormValues(result.product));
        setSavedAt(new Date());
        router.refresh();
        return;
      }
      if (result.fieldErrors?.slug) {
        setError(
          'slug',
          { message: result.fieldErrors.slug },
          { shouldFocus: true },
        );
      }
      const { ok: _ok, fieldErrors: _fields, ...rest } = result;
      setFailure(rest.formError ? rest : null);
    },
    // Hidden language fields can't take focus: show the language that has the error
    invalid => {
      const failed = PRODUCT_LOCALES.find(item => invalid.translations?.[item]);
      if (failed) {
        setLocale(failed);
      }
      // Collapsed variants with errors open, so their fields can show and take focus
      if (Array.isArray(invalid.variants)) {
        for (const details of document.querySelectorAll<HTMLDetailsElement>(
          'details[data-variant-index]',
        )) {
          if (invalid.variants[Number(details.dataset.variantIndex)]) {
            details.open = true;
          }
        }
      }
      if (!failed && invalid.media) {
        document
          .getElementById(fieldId('gallery'))
          ?.scrollIntoView({ block: 'center' });
      }
    },
  );

  const fieldId = (name: string) => `product-${name}`;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('form.main')}
          </Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id={fieldId('category')}
              label={t('form.category')}
              required
              error={errorText(errors.categoryId?.message)}
            >
              <Select disabled={isSubmitting} {...register('categoryId')}>
                <option value="">{t('form.choose')}</option>
                {categories.map(item => (
                  <option key={item.id} value={item.id}>
                    {getCategoryTitle(item)}
                    {item.isActive ? '' : ` — ${t('form.hidden')}`}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              id={fieldId('collection')}
              label={t('form.collection')}
              required
              hint={
                product && collectionId !== product.collection.id
                  ? t('form.collectionMoved')
                  : undefined
              }
              error={errorText(errors.collectionId?.message)}
            >
              <Select disabled={isSubmitting} {...register('collectionId')}>
                <option value="">{t('form.choose')}</option>
                {collections.map(item => (
                  <option key={item.id} value={item.id}>
                    {getCollectionTitle(item)} ({item.skuPrefix})
                    {item.isActive ? '' : ` — ${t('form.hidden')}`}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="flex flex-col gap-4">
              <FormField
                id={fieldId('status')}
                label={t('form.status')}
                hint={t('form.statusHint')}
              >
                <Select disabled={isSubmitting} {...register('status')}>
                  {PRODUCT_STATUSES.map(status => (
                    <option key={status} value={status}>
                      {t(`statuses.${status}`)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                  disabled={isSubmitting}
                  {...register('showOnSite')}
                />
                <span className="flex flex-col gap-0.5">
                  <Text as="span" size="sm" weight="medium">
                    {t('form.showOnSite')}
                  </Text>
                  <Text as="span" size="xs" variant="muted">
                    {showOnSite
                      ? t('form.showOnSiteHint')
                      : t('form.crmOnlyHint')}
                  </Text>
                </span>
              </label>
            </div>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-sm font-medium text-foreground">
                {t('form.badges')}
              </legend>
              <Controller
                control={control}
                name="badges"
                render={({ field }) => (
                  <div className="flex flex-col gap-2 pt-1.5">
                    {(['NONE', ...PRODUCT_BADGES] as const).map(badge => (
                      <label
                        key={badge}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="radio"
                          name={fieldId('badge')}
                          className="size-4 accent-primary"
                          disabled={isSubmitting}
                          checked={
                            badge === 'NONE'
                              ? field.value.length === 0
                              : field.value[0] === badge
                          }
                          onChange={() =>
                            field.onChange(badge === 'NONE' ? [] : [badge])
                          }
                        />
                        {t(`badges.${badge}`)}
                      </label>
                    ))}
                    {field.value.includes('NEW') && (
                      <FormField
                        id={fieldId('new-until')}
                        label={t('form.newUntil')}
                        hint={t('form.newUntilHint')}
                      >
                        <Input
                          type="date"
                          disabled={isSubmitting}
                          {...register('newUntil')}
                        />
                      </FormField>
                    )}
                    <Text size="xs" variant="muted">
                      {t('form.badgesHint')}
                    </Text>
                  </div>
                )}
              />
            </fieldset>
            <div className="sm:col-span-2">
              <SlugField
                id={fieldId('slug')}
                value={slug}
                pathPrefix="/product/"
                saved={Boolean(product)}
                hint={
                  slugChanged
                    ? t('form.slugRedirect', { slug: savedSlug })
                    : !product
                      ? t(slugEdited ? 'form.slugHint' : 'form.slugAuto')
                      : undefined
                }
                error={errorText(errors.slug?.message)}
                input={register('slug', {
                  // A cleared slug follows the titles again
                  onChange: event => {
                    if (!product) {
                      setSlugEdited(event.target.value !== '');
                    }
                  },
                })}
                generators={PRODUCT_LOCALES.map(item => ({
                  label: t(`form.slugFrom.${item}`),
                  disabled: !translations[item].title.trim(),
                  onClick: () => {
                    setSlugEdited(true);
                    setSlug(freeSlug(toSlug(translations[item].title), []));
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
          </div>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Heading headingLevel="h2" variant="card">
              {t('form.texts')}
            </Heading>
            <Segmented aria-label={t('form.language')}>
              {PRODUCT_LOCALES.map(item => (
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
          {translator && locale === 'en' ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={
                  isSubmitting || translating || !translations.uk.title.trim()
                }
                onClick={translateFromUk}
              >
                <Icon name="language" />
                {translating
                  ? t('form.translate.busy')
                  : t('form.translate.button')}
              </Button>
              <Text
                role="status"
                size="xs"
                variant={
                  translateNote === 'quota' ||
                  translateNote === 'off' ||
                  translateNote === 'failed'
                    ? 'destructive'
                    : 'muted'
                }
              >
                {t(`form.translate.${translateNote ?? 'hint'}`, {
                  provider: t(`form.translate.providers.${translator}`),
                })}
              </Text>
            </div>
          ) : null}
          {PRODUCT_LOCALES.map(item => {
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
                  required={
                    item === 'uk' || (status === 'PUBLISHED' && showOnSite)
                  }
                  error={errorText(fieldErrors?.title?.message)}
                >
                  <Input
                    maxLength={150}
                    {...register(`translations.${item}.title`, {
                      onChange: syncSlug,
                    })}
                  />
                </FormField>
                <FormField
                  id={id('description')}
                  label={t('form.description')}
                  required={
                    item === 'uk' || (status === 'PUBLISHED' && showOnSite)
                  }
                  error={errorText(fieldErrors?.description?.message)}
                >
                  <Textarea
                    rows={5}
                    maxLength={5000}
                    {...register(`translations.${item}.description`)}
                  />
                </FormField>
                <CharacteristicsField
                  locale={item}
                  control={control}
                  register={register}
                  errors={fieldErrors}
                  disabled={isSubmitting}
                />
                <FormField
                  id={id('care')}
                  label={t('form.care')}
                  hint={
                    categoryCare(item)
                      ? t('form.careFromCategory')
                      : t('form.careHint')
                  }
                  error={errorText(fieldErrors?.care?.message)}
                >
                  <Textarea
                    rows={3}
                    maxLength={2000}
                    // The text the site shows while this one is empty
                    placeholder={categoryCare(item) ?? undefined}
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

        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('form.attributes')}
          </Heading>
          {categoryId ? (
            <AttributeInputs
              attributes={productAttributes}
              path="attributes"
              register={register}
              control={control}
              idPrefix={fieldId('attr')}
              disabled={isSubmitting}
            />
          ) : (
            <Text size="sm" variant="muted">
              {t('form.attributesChooseCategory')}
            </Text>
          )}
          {droppedAttributes.length > 0 ? (
            <Text role="status" size="sm" variant="destructive">
              {t('form.attributesDropped', {
                names: droppedAttributes
                  .map(a => pickText(a.names, pageLocale, a.key))
                  .join(', '),
              })}
            </Text>
          ) : null}
        </Card>

        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('form.variants')}
          </Heading>
          <Text size="xs" variant="muted">
            {t('form.variantsHint')}
          </Text>
          <VariantsEditor
            control={control}
            register={register}
            getValues={getValues}
            errors={errors.variants}
            attributes={variantAttributes}
            gallery={media}
            skuPreview={skuPreview}
            skuRebuilt={
              !!product &&
              (categoryId !== product.category.id ||
                collectionId !== product.collection.id)
            }
            stockFromCrm={crmConnected}
            disabled={isSubmitting}
          />
          {errors.variants?.root?.message ? (
            <Text role="alert" size="sm" variant="destructive">
              {errorText(errors.variants.root.message)}
            </Text>
          ) : null}
        </Card>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Card id={fieldId('gallery')}>
          <Heading headingLevel="h2" variant="card">
            {t('form.gallery')}
            <span aria-hidden="true" className="ms-0.5 text-destructive">
              *
            </span>
          </Heading>
          <Text size="xs" variant="muted">
            {t('form.galleryHint')}
          </Text>
          {errors.media?.message ? (
            <Text role="alert" size="sm" variant="destructive">
              {errorText(errors.media.message)}
            </Text>
          ) : null}
          <Controller
            control={control}
            name="media"
            render={({ field }) => (
              <GalleryField
                value={field.value}
                onChange={field.onChange}
                ImageField={ImageField}
                disabled={isSubmitting}
              />
            )}
          />
        </Card>

        <Card>
          <Heading headingLevel="h2" variant="card">
            {t('form.recommendations')}
          </Heading>
          <Text size="xs" variant="muted">
            {t('form.recommendationsHint', {
              max: PRODUCT_RECOMMENDATION_LIMIT,
            })}
          </Text>
          <Controller
            control={control}
            name="recommendedIds"
            render={({ field }) => (
              <ItemPicker
                options={recommendationOptions}
                value={field.value}
                onChange={field.onChange}
                max={PRODUCT_RECOMMENDATION_LIMIT}
                disabled={isSubmitting}
                texts={{
                  searchLabel: t('form.recommendationsSearch'),
                  searchPlaceholder: t('form.recommendationsSearch'),
                  noResults: t('form.recommendationsNoResults'),
                  limitReached: t('form.recommendationsFull', {
                    max: PRODUCT_RECOMMENDATION_LIMIT,
                  }),
                  empty: t('form.recommendationsEmpty'),
                  dragHandle: t('form.dragHandle'),
                  sortable: sortableTexts,
                  remove: t('form.recommendationsRemove'),
                }}
              />
            )}
          />
        </Card>
      </div>

      {product ? (
        <div className="flex justify-start xl:col-span-2">
          <DeleteProductButton
            id={product.id}
            title={getProductTitle(product)}
          />
        </div>
      ) : null}

      {/* Always in reach: a change at the top is saved without scrolling the whole form */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-card backdrop-blur-sm xl:col-span-2">
        <div className="flex flex-wrap items-center justify-end gap-3">
          {failure?.formError ? (
            <div role="alert" className="flex flex-col items-end gap-1">
              <Text size="sm" variant="destructive">
                {t(`errors.${failure.formError}`, {
                  detail: failure.detail ?? '',
                })}
              </Text>
              {failure.issues?.length ? (
                <ul className="list-disc pl-5 text-sm text-destructive">
                  {failure.issues.map(issue => (
                    <li key={issue}>{t(`errors.publish.${issue}`)}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <Text
            role="status"
            size="sm"
            variant={isSubmitted && !isValid ? 'destructive' : 'muted'}
          >
            {isSubmitting
              ? null
              : isSubmitted && !isValid
                ? t('form.invalid')
                : isDirty
                  ? t('form.unsaved')
                  : savedAt
                    ? t('form.savedAt', {
                        time: savedAt.toLocaleTimeString(pageLocale, {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: 'Europe/Kyiv',
                        }),
                      })
                    : null}
          </Text>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? t('form.saving')
              : product
                ? t('form.save')
                : t('form.create')}
          </Button>
        </div>
      </div>
    </form>
  );
}

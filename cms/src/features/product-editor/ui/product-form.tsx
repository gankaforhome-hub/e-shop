'use client';

import { type ComponentType, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useLocale, useTranslations } from 'next-intl';

import { getCategoryTitle, type AdminCategory } from '@/entities/category';
import {
  getCollectionTitle,
  type AdminCollection,
} from '@/entities/collection';
import {
  getProductTitle,
  pickText,
  PRODUCT_BADGES,
  PRODUCT_STATUSES,
  type AdminProduct,
  type AdminProductListItem,
  type Attribute,
  type ProductLocale,
  type SalesChannel,
} from '@/entities/product';
import { useRouter } from '@/shared/i18n/navigation';
import { freeSlug, proposeSlug, toSlug } from '@/shared/lib/slug';
import { useLeaveWarning } from '@/shared/lib/use-leave-warning';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { findLocaleWithErrors, LocaleTabs } from '@/shared/ui/locale-tabs';
import { Select } from '@/shared/ui/select';
import { SlugField } from '@/shared/ui/slug-field';
import { Text } from '@/shared/ui/text';
import { Textarea } from '@/shared/ui/textarea';

import { AttributeInputs } from './attribute-inputs';
import { CharacteristicsField } from './characteristics-field';
import { DeleteProductButton } from './delete-product-button';
import { GalleryField, type ProductImageFieldProps } from './gallery-field';
import { ProductSaveBar, type ProductFormFailure } from './product-save-bar';
import { RecommendationsCard } from './recommendations-card';
import { useTranslateFromUk } from './use-translate-from-uk';
import { VariantsEditor } from './variants-editor';
import {
  createProductAction,
  updateProductAction,
} from '../api/product-actions';
import {
  getCategoryAttributes,
  PRODUCT_LOCALES,
  getProductFormSchema,
  isOnSite,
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
  /** Sales channels, the site included (`GET /admin/sales-channels`), in order */
  salesChannels: SalesChannel[];
  ImageField: ComponentType<ProductImageFieldProps>;
}

export function ProductForm({
  product,
  categories,
  collections,
  attributes,
  crmConnected,
  translator = null,
  products,
  salesChannels,
  ImageField,
}: ProductFormProps) {
  const t = useTranslations('products');
  const pageLocale = useLocale();
  const router = useRouter();
  const [locale, setLocale] = useState<ProductLocale>('uk');
  const [failure, setFailure] = useState<ProductFormFailure | null>(null);
  // When the last save went through (shown until the next change)
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const siteChannelId = salesChannels.find(
    channel => channel.key === 'site',
  )?.id;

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
    resolver: zodResolver(getProductFormSchema(siteChannelId)),
    defaultValues: toFormValues(product, siteChannelId),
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
    channelIds,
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
      'channelIds',
    ],
  });

  // The storefront shows only products in the site channel
  const onSite = isOnSite(channelIds, siteChannelId);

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

  const {
    translate: translateFromUk,
    translating,
    note: translateNote,
  } = useTranslateFromUk({ getValues, setValue, onTranslated: syncSlug });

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
      const failed = findLocaleWithErrors(
        PRODUCT_LOCALES,
        invalid.translations,
      );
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
              {salesChannels.length > 0 ? (
                <fieldset className="flex flex-col gap-2">
                  <legend className="pb-1 text-sm font-medium text-foreground">
                    {t('form.channels')}
                  </legend>
                  <Controller
                    control={control}
                    name="channelIds"
                    render={({ field }) => (
                      <>
                        {salesChannels.map(channel => (
                          <label
                            key={channel.id}
                            className="flex items-center gap-3 text-sm"
                          >
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-primary"
                              disabled={isSubmitting}
                              checked={field.value.includes(channel.id)}
                              onChange={event =>
                                field.onChange(
                                  event.target.checked
                                    ? [...field.value, channel.id]
                                    : field.value.filter(
                                        id => id !== channel.id,
                                      ),
                                )
                              }
                            />
                            {channel.name}
                          </label>
                        ))}
                      </>
                    )}
                  />
                  <Text size="xs" variant="muted">
                    {onSite ? t('form.channelsHint') : t('form.offSiteHint')}
                  </Text>
                </fieldset>
              ) : null}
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
            <LocaleTabs
              locales={PRODUCT_LOCALES}
              value={locale}
              onChange={setLocale}
              labelOf={item => t(`form.locales.${item}`)}
              hasError={item => Boolean(errors.translations?.[item])}
              label={t('form.language')}
            />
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
                  required={item === 'uk' || (status === 'PUBLISHED' && onSite)}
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
                  required={item === 'uk' || (status === 'PUBLISHED' && onSite)}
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

        <RecommendationsCard
          control={control}
          products={products}
          product={product}
          disabled={isSubmitting}
        />
      </div>

      {product ? (
        <div className="flex justify-start xl:col-span-2">
          <DeleteProductButton
            id={product.id}
            title={getProductTitle(product)}
          />
        </div>
      ) : null}

      <ProductSaveBar
        failure={failure}
        isNew={!product}
        isSubmitting={isSubmitting}
        invalid={isSubmitted && !isValid}
        isDirty={isDirty}
        savedAt={savedAt}
      />
    </form>
  );
}

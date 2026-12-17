'use client';

import { type Control, Controller } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import {
  getMediaThumbnail,
  type AdminProduct,
  type AdminProductListItem,
} from '@/entities/product';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { ItemPicker, type ItemPickerOption } from '@/shared/ui/item-picker';
import { Text } from '@/shared/ui/text';

import {
  PRODUCT_RECOMMENDATION_LIMIT,
  type ProductFormInput,
  type ProductFormValues,
} from '../model/product.schema';

interface RecommendationsCardProps {
  control: Control<ProductFormInput, unknown, ProductFormValues>;
  /** Every product (`GET /admin/products/order`): the choice */
  products: AdminProductListItem[];
  /** Absent: a new product */
  product?: AdminProduct;
  disabled: boolean;
}

/** "You may also like" of the product page: up to 4 products picked by hand, in order. */
export function RecommendationsCard({
  control,
  products,
  product,
  disabled,
}: RecommendationsCardProps) {
  const t = useTranslations('products');
  const sortableTexts = useSortableTexts();
  // Archived products are offered no more (an already chosen one stays visible to be removed);
  // the product itself can't recommend itself
  const options: ItemPickerOption[] = products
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

  return (
    <Card>
      <Heading headingLevel="h2" variant="card">
        {t('form.recommendations')}
      </Heading>
      <Text size="xs" variant="muted">
        {t('form.recommendationsHint', { max: PRODUCT_RECOMMENDATION_LIMIT })}
      </Text>
      <Controller
        control={control}
        name="recommendedIds"
        render={({ field }) => (
          <ItemPicker
            options={options}
            value={field.value}
            onChange={field.onChange}
            max={PRODUCT_RECOMMENDATION_LIMIT}
            disabled={disabled}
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
  );
}

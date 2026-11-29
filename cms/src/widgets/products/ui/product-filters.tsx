import { getTranslations } from 'next-intl/server';

import { getCategoryTitle, type AdminCategory } from '@/entities/category';
import {
  getCollectionTitle,
  type AdminCollection,
} from '@/entities/collection';
import { PRODUCT_STATUSES, type ProductListQuery } from '@/entities/product';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

interface ProductFiltersProps {
  query: ProductListQuery;
  categories: AdminCategory[];
  collections: AdminCollection[];
}

/**
 * Search and filters as a plain GET form: the URL is the state, no client code, and every
 * submit starts again at page 1.
 */
export async function ProductFilters({
  query,
  categories,
  collections,
}: ProductFiltersProps) {
  const t = await getTranslations('products');

  return (
    <form
      method="get"
      role="search"
      className="grid gap-4 rounded-xl border border-border bg-card p-4 shadow-card md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] xl:items-end"
    >
      <div className="flex flex-col gap-1.5 md:col-span-2 xl:col-span-1">
        <Label htmlFor="products-search">{t('search.label')}</Label>
        <Input
          id="products-search"
          type="search"
          name="search"
          maxLength={100}
          placeholder={t('search.placeholder')}
          defaultValue={query.search ?? ''}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-category">{t('filters.category')}</Label>
        <Select
          id="products-category"
          name="categoryId"
          defaultValue={query.categoryId ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {getCategoryTitle(category)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-collection">{t('filters.collection')}</Label>
        <Select
          id="products-collection"
          name="collectionId"
          defaultValue={query.collectionId ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {collections.map(collection => (
            <option key={collection.id} value={collection.id}>
              {getCollectionTitle(collection)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-status">{t('filters.status')}</Label>
        <Select
          id="products-status"
          name="status"
          defaultValue={query.status ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {PRODUCT_STATUSES.map(status => (
            <option key={status} value={status}>
              {t(`statuses.${status}`)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit">{t('search.submit')}</Button>
        <Button asChild variant="ghost">
          <AppLink href={routes.catalog.products}>{t('search.reset')}</AppLink>
        </Button>
      </div>
    </form>
  );
}

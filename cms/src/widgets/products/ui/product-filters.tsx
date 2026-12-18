import { getTranslations } from 'next-intl/server';

import { getCategoryTitle, type AdminCategory } from '@/entities/category';
import {
  getCollectionTitle,
  type AdminCollection,
} from '@/entities/collection';
import {
  PRODUCT_LIST_BADGES,
  PRODUCT_STATUSES,
  type ProductListQuery,
  type SalesChannel,
} from '@/entities/product';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

import { ProductFiltersForm } from './product-filters-form';

interface ProductFiltersProps {
  query: ProductListQuery;
  categories: AdminCategory[];
  collections: AdminCollection[];
  /** Sales channels, the site included, in order */
  salesChannels: SalesChannel[];
  // Without a CRM the "CRM" filter is hidden
  crmConnected: boolean;
}

/**
 * Search and filters as a GET form: the URL is the state and every change starts again at
 * page 1. `ProductFiltersForm` updates the list live (debounced search).
 */
export async function ProductFilters({
  query,
  categories,
  collections,
  salesChannels,
  crmConnected,
}: ProductFiltersProps) {
  const t = await getTranslations('products');
  // Filters and a column sort other than the default: "Reset" clears them all
  const active = [
    query.search,
    query.categoryId,
    query.collectionId,
    query.status,
    query.badge,
    query.missing,
    query.channel,
    query.crm,
    query.sort,
  ].filter(Boolean).length;

  return (
    <ProductFiltersForm
      method="get"
      role="search"
      className={
        crmConnected
          ? 'grid gap-4 rounded-xl border border-border bg-card p-4 shadow-card md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(7,minmax(0,1fr))_auto] xl:items-end'
          : 'grid gap-4 rounded-xl border border-border bg-card p-4 shadow-card md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(6,minmax(0,1fr))_auto] xl:items-end'
      }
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
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-badge">{t('filters.badge')}</Label>
        <Select
          id="products-badge"
          name="badge"
          defaultValue={query.badge ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {PRODUCT_LIST_BADGES.map(badge => (
            <option key={badge} value={badge}>
              {t(`badges.${badge}`)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-missing">{t('filters.translation')}</Label>
        <Select
          id="products-missing"
          name="missing"
          defaultValue={query.missing ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          <option value="en">{t('filters.missingEn')}</option>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="products-channel">{t('filters.site')}</Label>
        <Select
          id="products-channel"
          name="channel"
          defaultValue={query.channel ?? ''}
        >
          <option value="">{t('filters.any')}</option>
          {salesChannels.map(channel => (
            <option key={channel.id} value={channel.id}>
              {channel.name}
            </option>
          ))}
        </Select>
      </div>
      {crmConnected ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="products-crm">{t('filters.crm')}</Label>
          <Select id="products-crm" name="crm" defaultValue={query.crm ?? ''}>
            <option value="">{t('filters.any')}</option>
            <option value="missing">{t('filters.crmMissing')}</option>
          </Select>
        </div>
      ) : null}
      {/* The column sort survives filter changes */}
      {query.sort ? (
        <input type="hidden" name="sort" value={query.sort} />
      ) : null}
      {query.dir ? <input type="hidden" name="dir" value={query.dir} /> : null}
      <div className="flex gap-2">
        <Button type="submit">{t('search.submit')}</Button>
        <Button
          type="reset"
          variant={active > 0 ? 'outline' : 'ghost'}
          disabled={active === 0}
        >
          <Icon name="close" />
          {active > 0
            ? t('search.resetCount', { count: active })
            : t('search.reset')}
        </Button>
      </div>
    </ProductFiltersForm>
  );
}

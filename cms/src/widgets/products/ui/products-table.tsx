import { getLocale, getTranslations } from 'next-intl/server';

import {
  defaultSortDirection,
  formatPrice,
  getMediaThumbnail,
  type AdminProductPage,
  type ProductListQuery,
  type ProductListSort,
  type ProductStatus,
} from '@/entities/product';
import { routes } from '@/shared/config';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

import { ProductsPagination } from './products-pagination';

interface ProductsTableProps {
  page: AdminProductPage;
  query: ProductListQuery;
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
const cell = 'px-3 py-2.5 align-middle';
/** SKU and category: own columns on a wide list, under the title on a narrow one. */
const wide = 'hidden @3xl:table-cell';

/** The list with another column order; back to page 1, filters kept. */
const sortHref = (query: ProductListQuery, sort: ProductListSort) => {
  const current = query.sort ?? 'updated';
  const currentDir = query.dir ?? defaultSortDirection(current);
  const dir =
    sort === current
      ? currentDir === 'asc'
        ? 'desc'
        : 'asc'
      : defaultSortDirection(sort);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, sort, dir })) {
    if (value !== undefined && key !== 'page') {
      params.set(key, String(value));
    }
  }
  return routes.catalog.productsQuery(params.toString());
};

const STATUS_TONE: Record<ProductStatus, string> = {
  PUBLISHED: 'bg-brand-subtle text-brand',
  DRAFT: 'bg-muted text-muted-foreground',
  ARCHIVED: 'bg-muted text-muted-foreground line-through',
};

export async function ProductsTable({ page, query }: ProductsTableProps) {
  const [t, locale] = await Promise.all([
    getTranslations('products'),
    getLocale(),
  ]);

  if (page.items.length === 0) {
    return (
      <EmptyState
        icon="products"
        title={t('empty.title')}
        description={t('empty.description')}
      />
    );
  }

  const activeSort = query.sort ?? 'updated';
  const activeDir = query.dir ?? defaultSortDirection(activeSort);
  /** A column title that sorts the list; `aria-sort` on the active one. */
  const sortable = (sort: ProductListSort, label: string, className = '') => (
    <th
      scope="col"
      className={cn(head, className)}
      aria-sort={
        activeSort === sort
          ? activeDir === 'asc'
            ? 'ascending'
            : 'descending'
          : undefined
      }
    >
      <AppLink
        href={sortHref(query, sort)}
        className={cn(
          'group/sort inline-flex items-center gap-1 rounded-sm underline-offset-4 hover:text-foreground-emphasis hover:underline',
          activeSort === sort && 'text-foreground-emphasis',
        )}
      >
        {label}
        {/* Every sortable column shows a sort mark; the active one its direction */}
        <Icon
          name={
            activeSort !== sort
              ? 'sort'
              : activeDir === 'asc'
                ? 'arrow-up'
                : 'arrow-down'
          }
          className={cn(
            'size-3.5',
            activeSort !== sort &&
              'opacity-50 transition-opacity group-hover/sort:opacity-100',
          )}
        />
        <span className="sr-only">{t('table.sortBy')}</span>
      </AppLink>
    </th>
  );
  const date = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const price = (min: number | null, max: number | null) =>
    min === null
      ? '—'
      : min === max || max === null
        ? formatPrice(min, locale)
        : t('table.priceFrom', { price: formatPrice(min, locale) });

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('total', { count: page.total })}
      </Text>
      <div className="@container overflow-x-auto rounded-xl border border-border bg-card shadow-card transition-opacity duration-(--dur-normal) ease-subtle group-has-data-products-pending/products:opacity-60">
        <table className="w-full border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              {sortable('title', t('table.product'))}
              {sortable('sku', t('table.sku'), wide)}
              {sortable('price', t('table.price'))}
              <th scope="col" className={head}>
                {t('table.status')}
              </th>
              <th scope="col" className={cn(head, wide)}>
                {t('table.category')}
              </th>
              {sortable('created', t('table.created'), wide)}
              {sortable('updated', t('table.updated'), wide)}
              <th scope="col" className={head}>
                <span className="sr-only">{t('table.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {page.items.map(product => {
              const thumbnail = getMediaThumbnail(product.image);
              const title = product.title ?? product.slug;
              const category = product.category.title ?? product.category.slug;
              return (
                <tr
                  key={product.id}
                  className="border-b border-border last:border-b-0 hover:bg-accent/40"
                >
                  <td className={cell}>
                    <AppLink
                      href={routes.catalog.product(product.id)}
                      className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                        {thumbnail ? (
                          // Storage files are served as they are: the CMS has no image optimizer
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnail.publicUrl}
                            alt=""
                            loading="lazy"
                            width={48}
                            height={48}
                            style={{
                              objectPosition: product.image?.objectPosition,
                            }}
                            className="size-full object-cover"
                          />
                        ) : (
                          <Icon
                            name="products"
                            className="size-5 text-muted-foreground"
                          />
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium text-foreground-emphasis">
                            {title}
                          </span>
                          {/* English texts are only for the site */}
                          {product.showOnSite ? (
                            product.hasEnglish ? null : (
                              <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground">
                                {t('table.noEnglish')}
                              </span>
                            )
                          ) : (
                            <span className="inline-flex rounded-full bg-brand-subtle px-2 py-0.5 text-xs whitespace-nowrap text-brand">
                              {t('table.crmOnly')}
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {product.collection.title ?? product.collection.slug}
                          <span className="@3xl:hidden"> · {category}</span>
                        </span>
                      </span>
                    </AppLink>
                  </td>
                  <td className={cn(cell, wide, 'font-mono text-xs')}>
                    {product.skus[0] ?? '—'}
                    {product.skus.length > 1 ? (
                      <span className="ml-1 font-sans text-muted-foreground">
                        {t('table.moreSkus', {
                          count: product.skus.length - 1,
                        })}
                      </span>
                    ) : null}
                  </td>
                  <td className={`${cell} whitespace-nowrap tabular-nums`}>
                    {price(product.minPrice, product.maxPrice)}
                  </td>
                  <td className={cell}>
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                        STATUS_TONE[product.status],
                      )}
                    >
                      {t(`statuses.${product.status}`)}
                    </span>
                  </td>
                  <td className={cn(cell, wide)}>{category}</td>
                  <td
                    className={cn(cell, wide, 'whitespace-nowrap tabular-nums')}
                  >
                    {date.format(new Date(product.createdAt))}
                  </td>
                  <td
                    className={cn(cell, wide, 'whitespace-nowrap tabular-nums')}
                  >
                    {date.format(new Date(product.updatedAt))}
                  </td>
                  <td className={cn(cell, 'text-right')}>
                    <Button asChild variant="outline">
                      <AppLink
                        href={routes.catalog.product(product.id)}
                        aria-label={t('table.editAria', { title })}
                      >
                        <Icon name="edit" />
                        <span className="sr-only @3xl:not-sr-only">
                          {t('table.edit')}
                        </span>
                      </AppLink>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ProductsPagination page={page} query={query} />
    </div>
  );
}

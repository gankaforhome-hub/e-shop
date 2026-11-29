import { getLocale, getTranslations } from 'next-intl/server';

import {
  formatPrice,
  getMediaThumbnail,
  type AdminProductPage,
  type ProductListQuery,
  type ProductStatus,
} from '@/entities/product';
import { routes } from '@/shared/config';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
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
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full min-w-3xl border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              <th scope="col" className={head}>
                {t('table.product')}
              </th>
              <th scope="col" className={head}>
                {t('table.sku')}
              </th>
              <th scope="col" className={head}>
                {t('table.price')}
              </th>
              <th scope="col" className={head}>
                {t('table.status')}
              </th>
              <th scope="col" className={head}>
                {t('table.category')}
              </th>
            </tr>
          </thead>
          <tbody>
            {page.items.map(product => {
              const thumbnail = getMediaThumbnail(product.image);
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
                        <span className="font-medium text-foreground-emphasis">
                          {product.title ?? product.slug}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {product.collection.title ?? product.collection.slug}
                        </span>
                      </span>
                    </AppLink>
                  </td>
                  <td className={`${cell} font-mono text-xs`}>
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
                  <td className={cell}>
                    {product.category.title ?? product.category.slug}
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

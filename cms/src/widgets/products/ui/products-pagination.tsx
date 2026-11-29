import { getTranslations } from 'next-intl/server';

import {
  type AdminProductPage,
  type ProductListQuery,
} from '@/entities/product';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

interface ProductsPaginationProps {
  page: AdminProductPage;
  query: ProductListQuery;
}

/** `?page=` links that keep the search and the filters. */
const pageHref = (query: ProductListQuery, page: number) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, page })) {
    if (value !== undefined && !(key === 'page' && value === 1)) {
      params.set(key, String(value));
    }
  }
  const search = params.toString();
  return search
    ? routes.catalog.productsQuery(search)
    : routes.catalog.products;
};

export async function ProductsPagination({
  page,
  query,
}: ProductsPaginationProps) {
  const t = await getTranslations('products.pagination');
  const pages = Math.max(1, Math.ceil(page.total / page.pageSize));
  if (pages === 1) {
    return null;
  }

  return (
    <nav
      aria-label={t('label')}
      className="flex items-center justify-between gap-4"
    >
      {page.page > 1 ? (
        <Button asChild variant="ghost">
          <AppLink href={pageHref(query, page.page - 1)}>
            {t('previous')}
          </AppLink>
        </Button>
      ) : (
        <span />
      )}
      <Text size="sm" variant="muted" className="tabular-nums">
        {t('page', { page: page.page, pages })}
      </Text>
      {page.page < pages ? (
        <Button asChild variant="ghost">
          <AppLink href={pageHref(query, page.page + 1)}>{t('next')}</AppLink>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}

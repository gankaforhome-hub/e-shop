import { getLocale, getTranslations } from 'next-intl/server';

import {
  getCustomerName,
  type AdminCustomerPage,
  type CustomerListQuery,
} from '@/entities/customer';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { Text } from '@/shared/ui/text';

import { Badge } from './badge';
import { CustomersPagination } from './customers-pagination';

interface CustomersTableProps {
  page: AdminCustomerPage;
  query: CustomerListQuery;
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
const cell = 'px-3 py-2.5 align-middle';

export async function CustomersTable({ page, query }: CustomersTableProps) {
  const [t, locale] = await Promise.all([
    getTranslations('customers'),
    getLocale(),
  ]);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  if (page.items.length === 0) {
    return (
      <EmptyState
        icon="customers"
        title={t('empty.title')}
        description={t('empty.description')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('total', { count: page.total })}
      </Text>
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full min-w-2xl border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              <th scope="col" className={head}>
                {t('table.name')}
              </th>
              <th scope="col" className={head}>
                {t('table.status')}
              </th>
              <th scope="col" className={head}>
                {t('table.favorites')}
              </th>
              <th scope="col" className={head}>
                {t('table.created')}
              </th>
            </tr>
          </thead>
          <tbody>
            {page.items.map(customer => (
              <tr
                key={customer.id}
                className="border-b border-border last:border-b-0 hover:bg-accent/40"
              >
                <td className={cell}>
                  {/* The whole name is the link to the card */}
                  <AppLink
                    href={routes.marketing.customer(customer.id)}
                    className="flex flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="font-medium text-foreground-emphasis">
                      {getCustomerName(customer) ?? t('noName')}
                    </span>
                    <span className="text-xs break-all text-muted-foreground">
                      {customer.email}
                    </span>
                  </AppLink>
                </td>
                <td className={cell}>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={customer.emailVerified ? 'success' : 'muted'}>
                      {customer.emailVerified
                        ? t('badges.verified')
                        : t('badges.unverified')}
                    </Badge>
                    {customer.marketingEmail ? (
                      <Badge tone="brand">{t('badges.marketing')}</Badge>
                    ) : null}
                    {customer.hasGoogle ? (
                      <Badge tone="muted">{t('badges.google')}</Badge>
                    ) : null}
                  </div>
                </td>
                <td className={`${cell} tabular-nums`}>
                  {customer.favoritesCount}
                </td>
                <td className={`${cell} whitespace-nowrap tabular-nums`}>
                  {date.format(new Date(customer.createdAt))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CustomersPagination page={page} query={query} />
    </div>
  );
}

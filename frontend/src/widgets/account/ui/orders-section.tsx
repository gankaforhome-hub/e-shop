import { getOrders } from '@/entities/order/server';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Text } from '@/shared/ui/text';

import { ACCOUNT_GRID_CLASS, AccountCard } from './account-card';
import { formatDate, formatMoney } from '../lib/format';

/** Order history of the signed-in customer; an empty state until the API returns orders. */
export async function OrdersSection({ lang }: { lang: Locale }) {
  const [{ account }, orders] = await Promise.all([
    getDictionary(['account'], lang),
    getOrders(),
  ]);

  if (orders.length === 0) {
    return (
      <EmptyState
        icon="package"
        title={account.orders.emptyTitle}
        description={account.orders.emptyText}
      >
        <Button asChild>
          <AppLink href={routes.products()}>{account.orders.toCatalog}</AppLink>
        </Button>
      </EmptyState>
    );
  }

  return (
    <ul className={ACCOUNT_GRID_CLASS}>
      {orders.map(order => (
        <li key={order.id}>
          <AccountCard
            eyebrow={account.orders.orderNumber}
            title={order.number}
            meta={formatDate(lang, order.createdAt)}
            status={account.orders.status[order.status]}
            footer={
              <Text className="text-foreground-emphasis ml-auto font-medium">
                {formatMoney(lang, order.total, order.currency)}
              </Text>
            }
          />
        </li>
      ))}
    </ul>
  );
}

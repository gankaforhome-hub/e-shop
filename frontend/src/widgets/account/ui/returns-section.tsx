import { getReturns } from '@/entities/return/server';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';

import { ACCOUNT_GRID_CLASS, AccountCard } from './account-card';
import { formatDate } from '../lib/format';

/** Return requests of the signed-in customer; an empty state until the API returns any. */
export async function ReturnsSection({ lang }: { lang: Locale }) {
  const [{ account }, returns] = await Promise.all([
    getDictionary(['account'], lang),
    getReturns(),
  ]);

  if (returns.length === 0) {
    return (
      <EmptyState
        icon="undo"
        title={account.returns.emptyTitle}
        description={account.returns.emptyText}
      >
        <Button asChild variant="outline">
          <AppLink href={routes.info('returns-exchanges')}>
            {account.returns.conditions}
          </AppLink>
        </Button>
      </EmptyState>
    );
  }

  return (
    <ul className={ACCOUNT_GRID_CLASS}>
      {returns.map(item => (
        <li key={item.id}>
          <AccountCard
            eyebrow={`${account.returns.forOrder} ${item.orderNumber}`}
            title={item.number}
            meta={formatDate(lang, item.createdAt)}
            status={account.returns.status[item.status]}
          />
        </li>
      ))}
    </ul>
  );
}

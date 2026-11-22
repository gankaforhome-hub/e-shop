import { type Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { parseCustomerListQuery } from '@/entities/customer';
import { getAdminCustomers, getTopFavorites } from '@/entities/customer/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { getSectionMetadata } from '@/shared/i18n/get-section-metadata';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import {
  CustomerFilters,
  CustomersTable,
  TopFavorites,
} from '@/widgets/customers';

interface CustomersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return getSectionMetadata('marketing.customers');
}

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  const [t, user, params] = await Promise.all([
    getTranslations(),
    getCurrentUser(),
    searchParams,
  ]);
  const query = parseCustomerListQuery(params);
  // Personal data: order managers and admins (the API checks it again)
  const canView = canAccess(user.role, ['order-manager']);
  const [page, top] = canView
    ? await Promise.all([getAdminCustomers(query), getTopFavorites()])
    : [null, null];

  for (const result of [page, top]) {
    if (
      result &&
      !result.ok &&
      result.status !== 401 &&
      result.status !== 403
    ) {
      throw new Error(`GET /admin/customers failed with ${result.status}`);
    }
  }

  return (
    <div className="flex animate-in flex-col gap-8 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <PageHeader
        eyebrow={t('nav.groups.marketing.label')}
        title={t('sections.marketing.customers.title')}
        description={t('customers.description')}
      />
      {page?.ok ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <CustomerFilters query={query} />
            <CustomersTable page={page.data} query={query} />
          </div>
          {top?.ok ? <TopFavorites items={top.data} /> : null}
        </div>
      ) : (
        <EmptyState
          icon="customers"
          title={t('customers.forbidden.title')}
          description={t('customers.forbidden.description')}
        />
      )}
    </div>
  );
}

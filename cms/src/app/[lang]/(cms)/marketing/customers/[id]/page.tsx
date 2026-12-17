import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getCustomerName } from '@/entities/customer';
import { getAdminCustomer } from '@/entities/customer/server';
import { canAccess } from '@/entities/user';
import { getCurrentUser } from '@/entities/user/server';
import { throwOnApiError } from '@/shared/api/throw-on-api-error';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { BackLink } from '@/shared/ui/back-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { pageLayout } from '@/shared/ui/page-layout';
import { Text } from '@/shared/ui/text';
import { CustomerDetail } from '@/widgets/customers';

interface CustomerPageProps {
  params: Promise<{ id: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

// The title stays generic: no customer name in the tab title or history
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('sections.marketing.customers');
  return { title: await getPageTitle(t('title')) };
}

export default async function CustomerPage({ params }: CustomerPageProps) {
  const [{ id }, t, user] = await Promise.all([
    params,
    getTranslations(),
    getCurrentUser(),
  ]);
  // Opening the card is audited by the API, so only those who may see it ask
  const canView = canAccess(user.role, ['order-manager']);
  const result = canView ? await getAdminCustomer(id) : null;

  // A malformed id answers 400, an unknown one 404: both are a missing page
  if (
    result &&
    !result.ok &&
    (result.status === 400 || result.status === 404)
  ) {
    notFound();
  }
  throwOnApiError('GET /admin/customers/:id', result);

  return (
    <div className={pageLayout({ spacing: 'editor' })}>
      <BackLink href={routes.marketing.customers}>
        {t('customers.detail.back')}
      </BackLink>
      {result?.ok ? (
        <>
          <PageHeader
            eyebrow={t('sections.marketing.customers.title')}
            title={getCustomerName(result.data) ?? result.data.email}
            description={result.data.email}
          />
          <Text size="xs" variant="muted">
            {t('customers.detail.audited')}
          </Text>
          <CustomerDetail customer={result.data} />
        </>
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

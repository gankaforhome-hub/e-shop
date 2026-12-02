import { Suspense } from 'react';

import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import {
  AccountOverview,
  AccountOverviewSkeleton,
} from '@/features/auth/account';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { AccountShell } from '@/widgets/account';

interface AccountPageProps {
  params: Promise<{ lang: string }>;
}

export async function generateMetadata({
  params,
}: AccountPageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    return {};
  }

  const { account } = await getDictionary(['account'], lang);

  // Personal page: never indexed (AGENTS.md §9)
  return {
    title: account.account.title,
    robots: { index: false, follow: true },
  };
}

/** The customer's own page; the session is read inside the Suspense boundary. */
export default async function AccountPage({ params }: AccountPageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const { account } = await getDictionary(['account'], lang);

  return (
    <AccountShell lang={lang} currentId="profile">
      <Suspense fallback={<AccountOverviewSkeleton />}>
        <AccountOverview dict={account} />
      </Suspense>
    </AccountShell>
  );
}

import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { AccountShell } from '@/widgets/account';
import { AddressesSection } from '@/widgets/account/addresses';

interface PageProps {
  params: Promise<{ lang: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    return {};
  }

  const { account } = await getDictionary(['account'], lang);

  // Personal page: never indexed (AGENTS.md §9)
  return {
    title: account.nav.addresses,
    robots: { index: false, follow: true },
  };
}

export default async function AccountAddressesPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  return (
    <AccountShell lang={lang} currentId="addresses">
      <AddressesSection lang={lang} />
    </AccountShell>
  );
}

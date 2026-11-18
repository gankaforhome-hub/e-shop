import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { AccountShell, PaymentMethodsSection } from '@/widgets/account';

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
    title: account.nav.paymentMethods,
    robots: { index: false, follow: true },
  };
}

export default async function AccountPaymentMethodsPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  return (
    <AccountShell lang={lang} currentId="payment-methods">
      <PaymentMethodsSection lang={lang} />
    </AccountShell>
  );
}

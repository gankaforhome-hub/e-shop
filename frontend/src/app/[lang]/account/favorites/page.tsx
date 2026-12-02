import { Suspense } from 'react';

import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { AccountShell } from '@/widgets/account';
import { ProductGridSkeleton } from '@/widgets/sections/products/grid';
import { WishlistGrid } from '@/widgets/wishlist';

interface AccountFavoritesPageProps {
  params: Promise<{ lang: string }>;
}

export async function generateMetadata({
  params,
}: AccountFavoritesPageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    return {};
  }

  const { account } = await getDictionary(['account'], lang);

  return {
    title: account.nav.favorites,
    robots: { index: false, follow: true },
  };
}

export default async function AccountFavoritesPage({
  params,
}: AccountFavoritesPageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  return (
    <AccountShell lang={lang} currentId="favorites">
      {/* The customer's saved SKUs (session, request time) */}
      <Suspense fallback={<ProductGridSkeleton />}>
        <WishlistGrid lang={lang} />
      </Suspense>
    </AccountShell>
  );
}

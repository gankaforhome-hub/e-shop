import { RedirectType } from 'next/navigation';

import 'server-only';

import { getLocale } from 'next-intl/server';

import { getCurrentCustomer } from '@/entities/customer/server';
import { routes, toReturnPath } from '@/shared/config/routes';
import { redirect } from '@/shared/i18n/navigation';

interface SignedInRedirectProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Sign-in / sign-up for someone who is already signed in: straight to `?next=` or the account
 * page (replacing the form in the history). Reads cookies, so it renders in its own
 * `<Suspense fallback={null}>` beside the static form; guests get nothing.
 */
export async function SignedInRedirect({
  searchParams,
}: SignedInRedirectProps) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return null;
  }

  const { next } = await searchParams;
  return redirect(
    { href: toReturnPath(next) ?? routes.account, locale: await getLocale() },
    RedirectType.replace,
  );
}

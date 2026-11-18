import 'server-only';

import { getLocale } from 'next-intl/server';

import { routes } from '@/shared/config/routes';
import { redirect } from '@/shared/i18n/navigation';

import { getCurrentCustomer } from './get-current-customer';
import { type Customer } from '../model/types';

/**
 * Route guard for `/account/*`: the signed-in customer, or a redirect to sign-in for a guest,
 * who comes back to `returnTo` afterwards. Reads cookies: call it inside `<Suspense>`.
 */
export async function requireCustomer(
  returnTo: string = routes.account,
): Promise<Customer> {
  const customer = await getCurrentCustomer();
  if (customer) {
    return customer;
  }
  return redirect({
    href: routes.signInReturn(returnTo),
    locale: await getLocale(),
  });
}

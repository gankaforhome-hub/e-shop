import { routes } from '@/shared/config/routes';
import { type AccountDict } from '@/shared/i18n/types';

import { type INavItemConfig } from '../types';

/** Customer account sections, in sidebar / dropdown order. */
export function getAccountNavConfig(
  dict: AccountDict['nav'],
): INavItemConfig[] {
  return [
    { id: 'profile', label: dict.profile, href: routes.account, exact: true },
    { id: 'orders', label: dict.orders, href: routes.accountOrders },
    { id: 'returns', label: dict.returns, href: routes.accountReturns },
    { id: 'favorites', label: dict.favorites, href: routes.accountFavorites },
    { id: 'addresses', label: dict.addresses, href: routes.accountAddresses },
    {
      id: 'payment-methods',
      label: dict.paymentMethods,
      href: routes.accountPaymentMethods,
    },
  ];
}

import { cache } from 'react';

import 'server-only';

import { getCustomerCollection } from '@/shared/api/get-customer-collection';

import { orderSummarySchema, type OrderSummary } from '../model/summary';

/** The customer's order history, newest first; `[]` until the API has any. Deduplicated per request. */
export const getOrders = cache(async (): Promise<OrderSummary[]> =>
  getCustomerCollection('/user/me/orders', orderSummarySchema),
);

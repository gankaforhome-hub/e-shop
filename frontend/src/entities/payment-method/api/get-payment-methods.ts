import { cache } from 'react';

import 'server-only';

import { getCustomerCollection } from '@/shared/api/get-customer-collection';

import {
  savedPaymentMethodSchema,
  type SavedPaymentMethod,
} from '../model/schema';

/** The customer's saved cards; `[]` until the API has any. Deduplicated per request. */
export const getPaymentMethods = cache(
  async (): Promise<SavedPaymentMethod[]> =>
    getCustomerCollection('/user/me/payment-methods', savedPaymentMethodSchema),
);

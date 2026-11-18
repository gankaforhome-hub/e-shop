import { cache } from 'react';

import 'server-only';

import { getCustomerCollection } from '@/shared/api/get-customer-collection';

import { savedAddressSchema, type SavedAddress } from '../model/schema';

/** The customer's saved addresses, default first; `[]` until the API has any. Deduplicated per request. */
export const getAddresses = cache(async (): Promise<SavedAddress[]> => {
  const addresses = await getCustomerCollection(
    '/user/me/addresses',
    savedAddressSchema,
  );
  return [...addresses].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault),
  );
});

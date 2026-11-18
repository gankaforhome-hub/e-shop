import { cache } from 'react';

import 'server-only';

import { getCustomerCollection } from '@/shared/api/get-customer-collection';

import { returnRequestSchema, type ReturnRequest } from '../model/schema';

/** The customer's return requests, newest first; `[]` until the API has any. Deduplicated per request. */
export const getReturns = cache(async (): Promise<ReturnRequest[]> =>
  getCustomerCollection('/user/me/returns', returnRequestSchema),
);

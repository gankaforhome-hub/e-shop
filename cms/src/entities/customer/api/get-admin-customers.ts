import { cache } from 'react';

import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import {
  type AdminCustomerDetail,
  type AdminCustomerPage,
  type CustomerListQuery,
  type TopFavorite,
} from '../model/types';

//INFO DAL reads for the customer pages. They return the API result as is: the page decides what
//INFO a 403 or 404 looks like. No caching: personal data, read fresh and audited by the API.

export const CUSTOMERS_PAGE_SIZE = 20;

/** One page of customers, newest first. */
export function getAdminCustomers({
  search,
  verified,
  marketing,
  google,
  page,
}: CustomerListQuery): Promise<ApiRequestResult<AdminCustomerPage>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(CUSTOMERS_PAGE_SIZE),
  });
  if (search) {
    params.set('search', search);
  }
  for (const [key, value] of Object.entries({ verified, marketing, google })) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }
  return apiRequest<AdminCustomerPage>(`/admin/customers?${params}`);
}

/** One customer; deduplicated per request (the page and its metadata both read it). */
export const getAdminCustomer = cache(
  (id: string): Promise<ApiRequestResult<AdminCustomerDetail>> =>
    apiRequest<AdminCustomerDetail>(
      `/admin/customers/${encodeURIComponent(id)}`,
    ),
);

/** The most saved SKUs (no personal data). */
export function getTopFavorites(): Promise<ApiRequestResult<TopFavorite[]>> {
  return apiRequest<TopFavorite[]>('/admin/customers/favorites/top');
}

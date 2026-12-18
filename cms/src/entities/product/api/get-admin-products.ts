import { cache } from 'react';

import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import {
  type AdminProduct,
  type AdminProductListItem,
  type AdminProductPage,
  type AdminSalesChannel,
  type Attribute,
  type CrmSyncStatus,
  type ProductListQuery,
} from '../model/types';

//INFO DAL reads for the product pages. They return the API result as is: the page decides what
//INFO a 403 or 404 looks like. No caching: editors must see their own changes.

export const PRODUCTS_PAGE_SIZE = 20;

/** One page of the list with its search and filters. */
export function getAdminProducts(
  query: ProductListQuery,
): Promise<ApiRequestResult<AdminProductPage>> {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(PRODUCTS_PAGE_SIZE),
  });
  for (const key of [
    'search',
    'categoryId',
    'collectionId',
    'status',
    'badge',
    'missing',
    'crm',
    'sort',
    'dir',
  ] as const) {
    const value = query[key];
    if (value) {
      params.set(key, value);
    }
  }
  if (query.channel) {
    params.set('channelId', query.channel);
  }
  return apiRequest<AdminProductPage>(`/admin/products?${params}`);
}

/** Every product (any status) in the storefront order, for the drag-and-drop list. */
export async function getAdminProductOrder(): Promise<
  ApiRequestResult<AdminProductListItem[]>
> {
  const result = await apiRequest<{ items: AdminProductListItem[] }>(
    '/admin/products/order',
  );
  return result.ok ? { ...result, data: result.data.items } : result;
}

/** One product; deduplicated per request (the page and its metadata both read it). */
export const getAdminProduct = cache(
  (id: string): Promise<ApiRequestResult<AdminProduct>> =>
    apiRequest<AdminProduct>(`/admin/products/${encodeURIComponent(id)}`),
);

/** The attribute dictionary with the categories that use each attribute. */
export function getAttributes(): Promise<ApiRequestResult<Attribute[]>> {
  return apiRequest<Attribute[]>('/admin/attributes');
}

/** One attribute; deduplicated per request (the page and its metadata both read it). */
export const getAttribute = cache(
  (key: string): Promise<ApiRequestResult<Attribute>> =>
    apiRequest<Attribute>(`/admin/attributes/${encodeURIComponent(key)}`),
);

/** Sales channels (the site included), in order; deduplicated per request. */
export const getSalesChannels = cache(
  (): Promise<ApiRequestResult<AdminSalesChannel[]>> =>
    apiRequest<AdminSalesChannel[]>('/admin/sales-channels'),
);

/** Stock sync with the CRM (last runs); 503 when no CRM is connected. Deduplicated per request. */
export const getCrmSync = cache((): Promise<ApiRequestResult<CrmSyncStatus>> =>
  apiRequest<CrmSyncStatus>('/admin/crm/sync'),
);

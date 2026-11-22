import { cache } from 'react';

import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import { type AdminCategory, type ExternalCategoryList } from '../model/types';

//INFO DAL reads for the category pages. They return the API result as is: the page decides what
//INFO a 403 or 404 looks like. No caching: editors must see their own changes.

/** Every site category in order, inactive included. */
export function getAdminCategories(): Promise<
  ApiRequestResult<AdminCategory[]>
> {
  return apiRequest<AdminCategory[]>('/admin/categories');
}

/** One category; deduplicated per request (the page and its metadata both read it). */
export const getAdminCategory = cache(
  (id: string): Promise<ApiRequestResult<AdminCategory>> =>
    apiRequest<AdminCategory>(`/admin/categories/${encodeURIComponent(id)}`),
);

/** The CRM categories (mirror) and the site category each one feeds. */
export function getExternalCategories(): Promise<
  ApiRequestResult<ExternalCategoryList>
> {
  return apiRequest<ExternalCategoryList>('/admin/categories/external');
}

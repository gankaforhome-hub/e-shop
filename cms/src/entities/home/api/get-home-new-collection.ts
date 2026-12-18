import { cache } from 'react';

import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import { type HomeNewCollection } from '../model/types';

/**
 * Entries of the home "New collection" block, the shown one first. Returns the API result as
 * is: the page decides what a 403 looks like. No caching: editors must see their own changes.
 */
export function getHomeNewCollections(): Promise<
  ApiRequestResult<HomeNewCollection[]>
> {
  return apiRequest<HomeNewCollection[]>('/admin/home/new-collections');
}

/** One entry; shared by `generateMetadata` and the page of one request. */
export const getHomeNewCollection = cache(
  (id: string): Promise<ApiRequestResult<HomeNewCollection>> =>
    apiRequest<HomeNewCollection>(
      `/admin/home/new-collections/${encodeURIComponent(id)}`,
    ),
);

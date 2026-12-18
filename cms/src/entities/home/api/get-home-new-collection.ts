import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import { type HomeNewCollection } from '../model/types';

/**
 * The home "New collection" block as the CMS edits it. Returns the API result as is: the page
 * decides what a 403 looks like. No caching: editors must see their own changes.
 */
export function getHomeNewCollection(): Promise<
  ApiRequestResult<HomeNewCollection>
> {
  return apiRequest<HomeNewCollection>('/admin/home/new-collection');
}

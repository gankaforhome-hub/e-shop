import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import { type HomeFeatured } from '../model/types';

/**
 * The pinned products of the home "Recommended" block and every product that can be pinned.
 * Returns the API result as is: the page decides what a 403 looks like. No caching: editors must
 * see their own changes.
 */
export function getHomeFeatured(): Promise<ApiRequestResult<HomeFeatured>> {
  return apiRequest<HomeFeatured>('/admin/home/featured');
}

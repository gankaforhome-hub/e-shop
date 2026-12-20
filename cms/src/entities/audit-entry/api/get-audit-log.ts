import 'server-only';

import { apiRequest, type ApiRequestResult } from '@/shared/api/api-client';

import { type AuditListQuery, type AuditPage } from '../model/types';

export const AUDIT_PAGE_SIZE = 50;

/**
 * One page of the audit log, newest first. Root only: the API answers 403 to everyone else.
 * No caching: read fresh, and page 1 is itself audited by the API.
 */
export function getAuditLog({
  actorId,
  group,
  from,
  to,
  page,
}: AuditListQuery): Promise<ApiRequestResult<AuditPage>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(AUDIT_PAGE_SIZE),
  });
  for (const [key, value] of Object.entries({ actorId, group, from, to })) {
    if (value) {
      params.set(key, value);
    }
  }
  return apiRequest<AuditPage>(`/admin/audit?${params}`);
}

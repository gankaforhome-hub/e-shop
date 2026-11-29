'use server';

import { apiRequest } from '@/shared/api/api-client';

/** "Reconcile now": the API runs it in the background within seconds. */
export async function reconcileCrmAction(): Promise<{ ok: boolean }> {
  const result = await apiRequest<{ queued: true }>(
    '/admin/crm/sync/reconcile',
    {
      method: 'POST',
    },
  );
  return { ok: result.ok };
}

/** "Send the whole catalog": products the CRM lacks and failed pushes; returns how many were queued. */
export async function pushAllToCrmAction(): Promise<{
  ok: boolean;
  queued: number;
}> {
  const result = await apiRequest<{ queued: number }>(
    '/admin/crm/sync/push-all',
    { method: 'POST' },
  );
  return result.ok
    ? { ok: true, queued: result.data.queued }
    : { ok: false, queued: 0 };
}

'use server';

import { type AdminSalesChannel } from '@/entities/product';
import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';

import {
  salesChannelFormSchema,
  type SalesChannelErrorKey,
  type SalesChannelFormInput,
} from '../model/sales-channel.schema';

export type SalesChannelActionResult =
  | { ok: true; channel: AdminSalesChannel }
  | { ok: false; error: SalesChannelErrorKey; field?: 'name' };

type Failure = Extract<SalesChannelActionResult, { ok: false }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toFailure(status: number): Failure {
  if (status === 409) {
    return { ok: false, error: 'nameTaken', field: 'name' };
  }
  return { ok: false, error: statusErrorKey(status, { 404: 'notFound' }) };
}

/** Creates a channel (it goes last) or renames one. */
export async function saveSalesChannelAction(
  id: string | null,
  input: SalesChannelFormInput,
): Promise<SalesChannelActionResult> {
  const parsed = salesChannelFormSchema.safeParse(input);
  if (!parsed.success || (id !== null && !UUID.test(id))) {
    return { ok: false, error: 'serverError' };
  }

  const result = await apiRequest<AdminSalesChannel>(
    id ? `/admin/sales-channels/${id}` : '/admin/sales-channels',
    {
      method: id ? 'PATCH' : 'POST',
      json: {
        name: parsed.data.name,
        description: parsed.data.description || null,
      },
    },
  );

  return result.ok
    ? { ok: true, channel: result.data }
    : toFailure(result.status);
}

/** Every channel id in the new order; a stale list (a channel added or removed meanwhile) is 400. */
export async function reorderSalesChannelsAction(
  ids: string[],
): Promise<{ ok: true } | Failure> {
  if (ids.length === 0 || ids.length > 100 || !ids.every(id => UUID.test(id))) {
    return { ok: false, error: 'serverError' };
  }
  const result = await apiRequest<void>('/admin/sales-channels/order', {
    method: 'PATCH',
    json: { ids },
  });
  if (result.ok) {
    return { ok: true };
  }
  return result.status === 400
    ? { ok: false, error: 'staleOrder' }
    : toFailure(result.status);
}

/** Deletes an unused channel; the API answers 409 while products are in it. */
export async function deleteSalesChannelAction(
  id: string,
): Promise<{ ok: true } | Failure> {
  if (!UUID.test(id)) {
    return { ok: false, error: 'serverError' };
  }
  const result = await apiRequest<void>(`/admin/sales-channels/${id}`, {
    method: 'DELETE',
  });
  if (result.ok || result.status === 404) {
    return { ok: true };
  }
  return result.status === 409
    ? { ok: false, error: 'inUse' }
    : toFailure(result.status);
}

'use server';

import { z } from 'zod';

import { type CategoryImportSummary } from '@/entities/category';
import { apiRequest } from '@/shared/api/api-client';

export type ManageCategoriesErrorKey =
  | 'forbidden'
  | 'staleList'
  | 'crmOff'
  | 'crmFailed'
  | 'tooManyRequests'
  | 'serverError';

type Failure = { ok: false; error: ManageCategoriesErrorKey };

const toError = (status: number): ManageCategoriesErrorKey =>
  (
    ({
      400: 'staleList',
      401: 'forbidden',
      403: 'forbidden',
      429: 'tooManyRequests',
      502: 'crmFailed',
      503: 'crmOff',
    }) as const
  )[status as 400] ?? 'serverError';

const idsSchema = z.array(z.string().uuid()).min(1).max(500);

/** Saves the order: every category id; a stale list (someone else changed it) is refused. */
export async function reorderCategoriesAction(
  ids: string[],
): Promise<{ ok: true } | Failure> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) {
    return { ok: false, error: 'serverError' };
  }
  const result = await apiRequest<void>('/admin/categories/order', {
    method: 'PATCH',
    json: { ids: parsed.data },
  });
  return result.ok
    ? { ok: true }
    : { ok: false, error: toError(result.status) };
}

/** Reads every CRM category into the mirror (site categories are not changed). */
export async function importCategoriesAction(): Promise<
  { ok: true; summary: CategoryImportSummary } | Failure
> {
  const result = await apiRequest<CategoryImportSummary>(
    '/admin/categories/external/import',
    { method: 'POST' },
  );
  return result.ok
    ? { ok: true, summary: result.data }
    : { ok: false, error: toError(result.status) };
}

import { cookies } from 'next/headers';

import 'server-only';
import { z } from 'zod';

import { ACCESS_TOKEN_COOKIE } from '@/shared/lib/session';

import { customerRequest } from './auth-api';
import { logBackendFallback } from './backend-fallback';

/**
 * DAL read of a list owned by the signed-in customer (`GET /user/me/...`, a JSON array).
 * Returns `[]` without a session, while the endpoint does not exist yet (404) or when the API
 * is down, so the account screens fall back to their empty states. A body that does not match
 * the schema is logged and also read as empty. Reads cookies: call it inside `<Suspense>`.
 */
export async function getCustomerCollection<T>(
  path: string,
  itemSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T[]> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return [];
  }

  const result = await customerRequest<unknown>(path, {
    method: 'GET',
    accessToken,
  });
  if (!result.ok) {
    return [];
  }

  const parsed = z.array(itemSchema).safeParse(result.data);
  if (!parsed.success) {
    logBackendFallback(path, parsed.error);
    return [];
  }
  return parsed.data;
}

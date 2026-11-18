import { cookies } from 'next/headers';

import 'server-only';

import { customerRequest, type ApiResult } from '@/shared/api/auth-api';
import { ACCESS_TOKEN_COOKIE } from '@/shared/lib/session';

import { type AddressInput } from '../model/schema';

const NO_SESSION_STATUS = 401;

/** `POST /user/me/addresses`. A failure carries the HTTP status (401 without a session). */
export async function createAddress(
  input: AddressInput,
): Promise<ApiResult<unknown>> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return { ok: false, status: NO_SESSION_STATUS };
  }

  return customerRequest('/user/me/addresses', {
    method: 'POST',
    body: input,
    accessToken,
  });
}

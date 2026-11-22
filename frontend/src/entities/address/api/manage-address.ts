import { cookies } from 'next/headers';

import 'server-only';

import { customerRequest, type ApiResult } from '@/shared/api/auth-api';
import { ACCESS_TOKEN_COOKIE } from '@/shared/lib/session';

import { type AddressInput } from '../model/schema';

const NO_SESSION_STATUS = 401;

async function withSession<T>(
  call: (accessToken: string) => Promise<ApiResult<T>>,
): Promise<ApiResult<T>> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  return accessToken
    ? call(accessToken)
    : { ok: false, status: NO_SESSION_STATUS };
}

const addressPath = (id: string) =>
  `/user/me/addresses/${encodeURIComponent(id)}`;

/** `PUT /user/me/addresses/:id` (a full replacement). 404 for an unknown or foreign id. */
export const updateAddress = (id: string, input: AddressInput) =>
  withSession(accessToken =>
    customerRequest(addressPath(id), {
      method: 'PUT',
      body: input,
      accessToken,
    }),
  );

/** `POST /user/me/addresses/:id/default`. */
export const setDefaultAddress = (id: string) =>
  withSession(accessToken =>
    customerRequest(`${addressPath(id)}/default`, {
      method: 'POST',
      accessToken,
    }),
  );

/** `DELETE /user/me/addresses/:id`; the newest left becomes the default. */
export const deleteAddress = (id: string) =>
  withSession(accessToken =>
    customerRequest(addressPath(id), { method: 'DELETE', accessToken }),
  );

'use server';

import { createAddress } from '@/entities/address/server';

import {
  getAddressFormSchema,
  type AddressFormFields,
} from '../model/address.schema';

export type CreateAddressResult = { ok: true } | { ok: false };

/**
 * Validates again on the server (the client check is not trusted) and posts the address to
 * `POST /user/me/addresses`. Any failure, including a missing endpoint, is a plain `{ ok: false }`.
 */
export async function createAddressAction(
  values: AddressFormFields,
): Promise<CreateAddressResult> {
  // Messages are irrelevant here: only the verdict is used
  const input = getAddressFormSchema(key => key).safeParse(values);
  if (!input.success) {
    return { ok: false };
  }

  const result = await createAddress(input.data);
  return result.ok ? { ok: true } : { ok: false };
}

'use server';

import { z } from 'zod';

import {
  createAddress,
  deleteAddress,
  setDefaultAddress,
  updateAddress,
} from '@/entities/address/server';

import {
  getAddressFormSchema,
  type AddressFormFields,
} from '../model/address.schema';

export type AddressActionResult = { ok: true } | { ok: false };

const addressIdSchema = z.string().uuid();

/**
 * Validates again on the server (the client check is not trusted) and saves the address:
 * `POST /user/me/addresses` without `id`, `PUT /user/me/addresses/:id` with one. Any failure
 * is a plain `{ ok: false }`.
 */
export async function saveAddressAction(
  values: AddressFormFields,
  id?: string,
): Promise<AddressActionResult> {
  // Messages are irrelevant here: only the verdict is used
  const input = getAddressFormSchema(key => key).safeParse(values);
  const addressId =
    id === undefined ? undefined : addressIdSchema.safeParse(id);
  if (!input.success || (addressId && !addressId.success)) {
    return { ok: false };
  }

  const result = addressId?.success
    ? await updateAddress(addressId.data, input.data)
    : await createAddress(input.data);
  return { ok: result.ok };
}

export async function setDefaultAddressAction(
  id: string,
): Promise<AddressActionResult> {
  const addressId = addressIdSchema.safeParse(id);
  if (!addressId.success) {
    return { ok: false };
  }
  return { ok: (await setDefaultAddress(addressId.data)).ok };
}

export async function deleteAddressAction(
  id: string,
): Promise<AddressActionResult> {
  const addressId = addressIdSchema.safeParse(id);
  if (!addressId.success) {
    return { ok: false };
  }
  return { ok: (await deleteAddress(addressId.data)).ok };
}

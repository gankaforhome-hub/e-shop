import { z } from 'zod';

import { deliveryMethods, deliveryRegions } from '@/entities/order';

/**
 * Contract of `GET /user/me/addresses` (list) and `POST /user/me/addresses` (body without `id`).
 * Field names match the checkout form. Fields that do not apply to the delivery method are `null`.
 */
export const savedAddressSchema = z.object({
  id: z.string(),
  region: z.enum(deliveryRegions),
  deliveryMethod: z.enum(deliveryMethods),
  firstName: z.string(),
  lastName: z.string(),
  /** E.164 */
  phone: z.string(),
  city: z.string(),
  /** Nova Poshta branch / locker label */
  npPoint: z.string().nullable(),
  street: z.string().nullable(),
  house: z.string().nullable(),
  flat: z.string().nullable(),
  /** International only */
  country: z.string().nullable(),
  postalCode: z.string().nullable(),
  address: z.string().nullable(),
  isDefault: z.boolean(),
});

export const addressInputSchema = savedAddressSchema.omit({ id: true });

export type SavedAddress = z.infer<typeof savedAddressSchema>;
export type AddressInput = z.infer<typeof addressInputSchema>;

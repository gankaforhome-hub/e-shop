import { z } from 'zod';

/**
 * Contract of `GET /user/me/payment-methods` (list): a card saved with the payment provider.
 * The storefront never sees a full card number, only what is safe to show.
 */
export const savedPaymentMethodSchema = z.object({
  id: z.string(),
  brand: z.enum(['visa', 'mastercard', 'other']),
  last4: z.string().length(4),
  expMonth: z.number().int().min(1).max(12),
  expYear: z.number().int(),
  isDefault: z.boolean(),
});

export type SavedPaymentMethod = z.infer<typeof savedPaymentMethodSchema>;

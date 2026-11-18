import { z } from 'zod';

import { type OrderStatus } from './types';

const orderStatuses = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const satisfies readonly OrderStatus[];

/** Contract of `GET /user/me/orders` (list): one row of the order history. */
export const orderSummarySchema = z.object({
  id: z.string(),
  /** Number the customer sees, e.g. "GH-10024" */
  number: z.string(),
  status: z.enum(orderStatuses),
  /** ISO 8601 */
  createdAt: z.string(),
  total: z.number(),
  currency: z.literal('UAH'),
  itemsCount: z.number().int(),
});

export type OrderSummary = z.infer<typeof orderSummarySchema>;

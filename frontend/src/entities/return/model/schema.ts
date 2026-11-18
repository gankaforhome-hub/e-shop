import { z } from 'zod';

export const returnStatuses = [
  'requested',
  'approved',
  'received',
  'refunded',
  'rejected',
] as const;

/** Contract of `GET /user/me/returns` (list): one return request. */
export const returnRequestSchema = z.object({
  id: z.string(),
  number: z.string(),
  /** Number of the order the return belongs to */
  orderNumber: z.string(),
  status: z.enum(returnStatuses),
  /** ISO 8601 */
  createdAt: z.string(),
});

export type ReturnStatus = (typeof returnStatuses)[number];
export type ReturnRequest = z.infer<typeof returnRequestSchema>;

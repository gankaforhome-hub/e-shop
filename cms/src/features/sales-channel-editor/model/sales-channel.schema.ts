import { z } from 'zod';

//INFO Mirrors backend `SalesChannelDto`: a name ≤ 60, unique (case ignored, the API checks), and an
//INFO optional comment ≤ 500.
//INFO Messages are keys of `salesChannels.errors`.

export type SalesChannelErrorKey =
  | 'required'
  | 'tooLong'
  | 'nameTaken'
  | 'staleOrder'
  | 'inUse'
  | 'forbidden'
  | 'notFound'
  | 'tooManyRequests'
  | 'serverError';

export const salesChannelFormSchema = z.object({
  name: z.string().trim().min(1, 'required').max(60, 'tooLong'),
  /** `''` = no comment */
  description: z.string().trim().max(500, 'tooLong'),
});

export type SalesChannelFormInput = z.input<typeof salesChannelFormSchema>;
export type SalesChannelFormValues = z.output<typeof salesChannelFormSchema>;

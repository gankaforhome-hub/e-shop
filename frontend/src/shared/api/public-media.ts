import { z } from 'zod';

import { type Media } from '@/shared/types';

/**
 * Image of a public API response (`PublicMediaResponse`, backend
 * `modules/media/responses/public-media.response.ts`): collection covers, hero banners.
 * Only the fields the storefront reads are listed.
 */
export const publicMediaSchema = z.object({
  id: z.string(),
  src: z.string(),
  alt: z.string(),
  width: z.number(),
  height: z.number(),
  blurDataUrl: z.string().nullable(),
  objectPosition: z.string(),
  // Optional: an API from before the zoom field still parses
  zoom: z.number().min(1).max(3).optional(),
});

export type PublicMediaResponse = z.infer<typeof publicMediaSchema>;

/** API image → `Media` for `AppMedia` (blur placeholder only when generated). */
export const toMedia = ({
  id,
  src,
  alt,
  blurDataUrl,
  width,
  height,
  objectPosition,
  zoom,
}: PublicMediaResponse): Media => ({
  id,
  src,
  alt,
  ...(blurDataUrl && { blurDataURL: blurDataUrl }),
  width,
  height,
  objectPosition,
  ...(zoom !== undefined && zoom > 1 && { zoom }),
});

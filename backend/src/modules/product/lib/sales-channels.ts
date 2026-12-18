import { Prisma } from '@prisma/client';

/** `sales_channels.key` of the storefront channel (created by the migration, never deleted). */
export const SITE_CHANNEL_KEY = 'site';

/** Products linked to the site channel: the only ones the storefront may show. */
export const ON_SITE = {
  salesChannels: { some: { channel: { key: SITE_CHANNEL_KEY } } },
} satisfies Prisma.ProductWhereInput;

/** Just the site link of a product: an empty list means "not on the site". */
export const SITE_LINK = {
  where: { channel: { key: SITE_CHANNEL_KEY } },
  select: { channelId: true },
} satisfies Prisma.ProductSalesChannelFindManyArgs;

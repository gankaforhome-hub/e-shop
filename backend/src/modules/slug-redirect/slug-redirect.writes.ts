import { E_Locale, Prisma } from '@prisma/client';

export const SLUG_ENTITY_TYPES = ['collection', 'category', 'product'] as const;
export type SlugEntityType = (typeof SLUG_ENTITY_TYPES)[number];

const LOCALES = Object.values(E_Locale);

/**
 * Inside the transaction that creates an entity or gives it `slug`: a live slug wins over an
 * old one, so a redirect of that slug (another entity's past address or this one's) goes.
 */
export async function claimSlug(
  tx: Prisma.TransactionClient,
  entityType: SlugEntityType,
  slug: string,
): Promise<void> {
  await tx.slugRedirect.deleteMany({ where: { entityType, oldSlug: slug } });
}

/**
 * Inside the transaction of a slug change: the old address leads to the entity (by id, so
 * old → newer → newest never chains) in every language, and the new slug is claimed.
 */
export async function recordSlugChange(
  tx: Prisma.TransactionClient,
  entityType: SlugEntityType,
  entityId: string,
  oldSlug: string,
  newSlug: string,
): Promise<void> {
  if (oldSlug === newSlug) {
    return;
  }
  await claimSlug(tx, entityType, newSlug);
  await tx.slugRedirect.createMany({
    data: LOCALES.map(languageCode => ({
      entityType,
      languageCode,
      oldSlug,
      entityId,
    })),
    skipDuplicates: true,
  });
}

/** Inside the delete transaction: the entity's old addresses go with it. */
export async function dropRedirects(
  tx: Prisma.TransactionClient,
  entityType: SlugEntityType,
  entityId: string,
): Promise<void> {
  await tx.slugRedirect.deleteMany({ where: { entityType, entityId } });
}

import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
import { SITE_LINK } from '@modules/product/lib/sales-channels';
import { E_Locale, E_ProductStatus, Prisma } from '@prisma/client';

const CANDIDATE_INCLUDE = {
  translations: {
    where: { languageCode: E_Locale.uk },
    select: { title: true },
  },
  media: { orderBy: { sortOrder: 'asc' }, take: 1, include: { media: true } },
  variants: {
    orderBy: { sortOrder: 'asc' },
    select: {
      sku: true,
      isActive: true,
      stock: true,
      crmReserved: true,
      reserved: true,
      allowPreorder: true,
    },
  },
  category: { select: { isActive: true } },
  collection: { select: { isActive: true } },
  homeFeatured: { select: { sortOrder: true } },
  salesChannels: SITE_LINK,
} satisfies Prisma.ProductInclude;

export type HomeCandidate = Prisma.ProductGetPayload<{
  include: typeof CANDIDATE_INCLUDE;
}>;

const NEW_COLLECTION_INCLUDE = {
  translations: { orderBy: { languageCode: 'asc' } },
  leftImage: true,
  rightImage: true,
  collection: {
    select: {
      id: true,
      slug: true,
      isActive: true,
      translations: {
        select: { languageCode: true, title: true },
        orderBy: { languageCode: 'asc' },
      },
    },
  },
} satisfies Prisma.HomeNewCollectionInclude;

export type HomeNewCollectionRow = Prisma.HomeNewCollectionGetPayload<{
  include: typeof NEW_COLLECTION_INCLUDE;
}>;

export type HomeNewCollectionData = {
  collectionId: string | null;
  leftImageId: string | null;
  rightImageId: string | null;
  releaseDate: Date | null;
  isActive: boolean;
};

export type HomeNewCollectionText = {
  languageCode: E_Locale;
  subtitle: string | null;
  teaser: string | null;
};

@Injectable()
export class HomeRepository {
  constructor(private readonly db: PrismaService) {}

  //COMMENT every product that is not archived, plus pinned archived ones (so the editor can unpin them)
  findCandidates(): Promise<HomeCandidate[]> {
    return this.db.product.findMany({
      where: {
        OR: [
          { status: { not: E_ProductStatus.ARCHIVED } },
          { homeFeatured: { isNot: null } },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
      include: CANDIDATE_INCLUDE,
    });
  }

  countProducts(ids: string[]): Promise<number> {
    return this.db.product.count({ where: { id: { in: ids } } });
  }

  async setFeatured(productIds: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      this.db.homeFeaturedProduct.deleteMany(),
      this.db.homeFeaturedProduct.createMany({
        data: productIds.map((productId, index) => ({
          productId,
          sortOrder: index,
        })),
      }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  findNewCollections(): Promise<HomeNewCollectionRow[]> {
    return this.db.homeNewCollection.findMany({
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      include: NEW_COLLECTION_INCLUDE,
    });
  }

  findNewCollection(id: string): Promise<HomeNewCollectionRow | null> {
    return this.db.homeNewCollection.findUnique({
      where: { id },
      include: NEW_COLLECTION_INCLUDE,
    });
  }

  /** The entry on the storefront (switched on), if any. */
  findActiveNewCollection(): Promise<HomeNewCollectionRow | null> {
    return this.db.homeNewCollection.findFirst({
      where: { isActive: true },
      include: NEW_COLLECTION_INCLUDE,
    });
  }

  collectionExists(id: string): Promise<boolean> {
    return this.db.collection.count({ where: { id } }).then(count => count > 0);
  }

  countMedia(ids: string[]): Promise<number> {
    return this.db.media.count({ where: { id: { in: ids } } });
  }

  /**
   * Creates (no `id`) or replaces an entry with its texts as a set; a shown entry takes the place
   * of the one shown before. Returns the entry id.
   */
  saveNewCollection(
    id: string | undefined,
    data: HomeNewCollectionData,
    texts: HomeNewCollectionText[],
    audit: Omit<IAuditEntry, 'targetId'>,
  ): Promise<string> {
    return this.db.$transaction(async tx => {
      if (data.isActive) {
        await tx.homeNewCollection.updateMany({
          where: { isActive: true, ...(id && { id: { not: id } }) },
          data: { isActive: false },
        });
      }
      const entry = id
        ? await tx.homeNewCollection.update({ where: { id }, data })
        : await tx.homeNewCollection.create({ data });
      await tx.homeNewCollectionTranslation.deleteMany({
        where: { newCollectionId: entry.id },
      });
      await tx.homeNewCollectionTranslation.createMany({
        data: texts.map(text => ({ newCollectionId: entry.id, ...text })),
      });
      await tx.auditLog.create({ data: { ...audit, targetId: entry.id } });
      return entry.id;
    });
  }

  /** Puts `id` on the storefront (null: none, the static block). */
  async setShownNewCollection(
    id: string | null,
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction([
      this.db.homeNewCollection.updateMany({
        where: { isActive: true, ...(id && { id: { not: id } }) },
        data: { isActive: false },
      }),
      ...(id
        ? [
            this.db.homeNewCollection.update({
              where: { id },
              data: { isActive: true },
            }),
          ]
        : []),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  async deleteNewCollection(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      this.db.homeNewCollection.delete({ where: { id } }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }
}

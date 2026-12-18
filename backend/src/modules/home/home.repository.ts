import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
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
} satisfies Prisma.ProductInclude;

export type HomeCandidate = Prisma.ProductGetPayload<{
  include: typeof CANDIDATE_INCLUDE;
}>;

/** The block's single row */
const NEW_COLLECTION_ID = 1;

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

  findNewCollection(): Promise<HomeNewCollectionRow | null> {
    return this.db.homeNewCollection.findUnique({
      where: { id: NEW_COLLECTION_ID },
      include: NEW_COLLECTION_INCLUDE,
    });
  }

  collectionExists(id: string): Promise<boolean> {
    return this.db.collection.count({ where: { id } }).then(count => count > 0);
  }

  countMedia(ids: string[]): Promise<number> {
    return this.db.media.count({ where: { id: { in: ids } } });
  }

  //COMMENT the whole block: its texts are replaced as a set
  async saveNewCollection(
    data: HomeNewCollectionData,
    texts: HomeNewCollectionText[],
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction([
      this.db.homeNewCollection.upsert({
        where: { id: NEW_COLLECTION_ID },
        create: { id: NEW_COLLECTION_ID, ...data },
        update: data,
      }),
      this.db.homeNewCollectionTranslation.deleteMany({
        where: { blockId: NEW_COLLECTION_ID },
      }),
      this.db.homeNewCollectionTranslation.createMany({
        data: texts.map(text => ({ blockId: NEW_COLLECTION_ID, ...text })),
      }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }
}

import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import {
  claimSlug,
  dropRedirects,
  recordSlugChange,
} from '@modules/slug-redirect/slug-redirect.writes';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const ADMIN_INCLUDE = {
  // Enum order: uk first
  translations: { orderBy: { languageCode: 'asc' } },
  coverImage: true,
  _count: { select: { banners: true, products: true } },
} satisfies Prisma.CollectionInclude;

export type AdminCollection = Prisma.CollectionGetPayload<{
  include: typeof ADMIN_INCLUDE;
}>;

export type CollectionCreateData = Omit<
  Prisma.CollectionUncheckedCreateInput,
  'id' | 'translations' | 'createdAt' | 'updatedAt'
>;

export type CollectionUpdateData = Omit<
  Prisma.CollectionUncheckedUpdateInput,
  'id' | 'translations' | 'createdAt' | 'updatedAt'
>;

export type TranslationData = Omit<
  Prisma.CollectionTranslationUncheckedCreateInput,
  'collectionId'
>;

@Injectable()
export class AdminCollectionRepository {
  constructor(private readonly db: PrismaService) {}

  findAll(): Promise<AdminCollection[]> {
    return this.db.collection.findMany({
      orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
      include: ADMIN_INCLUDE,
    });
  }

  findById(id: string): Promise<AdminCollection | null> {
    return this.db.collection.findUnique({
      where: { id },
      include: ADMIN_INCLUDE,
    });
  }

  // Ids among the given ones that exist, for validating references
  async existingMediaIds(ids: string[]): Promise<Set<string>> {
    const rows = await this.db.media.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    return new Set(rows.map(row => row.id));
  }

  async seasonExists(slug: string): Promise<boolean> {
    return (await this.db.season.count({ where: { slug } })) > 0;
  }

  async slugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const count = await this.db.collection.count({
      where: { slug, ...(exceptId && { id: { not: exceptId } }) },
    });
    return count > 0;
  }

  //COMMENT another collection has it, or a SKU still carries it (a product moved away keeps a SKU
  //COMMENT already sent to the CRM), so a new SKU could repeat that one
  async skuPrefixTaken(
    skuPrefix: string,
    exceptId?: string,
    client: Prisma.TransactionClient = this.db,
  ): Promise<boolean> {
    const collections = await client.collection.count({
      where: { skuPrefix, ...(exceptId && { id: { not: exceptId } }) },
    });
    if (collections > 0) return true;
    // Standard shape only: `<collection>-<category 2>-…`
    const [skus] = await client.$queryRaw<[{ used: boolean }]>`
      SELECT EXISTS (
        SELECT 1 FROM "product_variants" WHERE "sku" ~ ${`^${skuPrefix}-[0-9A-Z]{2,3}-[0-9]{3}-[0-9]{2}$`}
      ) AS "used"`;
    return skus.used;
  }

  countAll(): Promise<number> {
    return this.db.collection.count();
  }

  async countByIds(ids: string[]): Promise<number> {
    return this.db.collection.count({ where: { id: { in: ids } } });
  }

  async create(
    data: CollectionCreateData,
    translations: TranslationData[],
    audit: Omit<IAuditEntry, 'targetId'>,
  ): Promise<string> {
    return this.db.$transaction(async tx => {
      await claimSlug(tx, 'collection', data.slug);
      const { id } = await tx.collection.create({
        data: {
          ...data,
          skuPrefix: data.skuPrefix ?? (await this.nextFreeSkuPrefix(tx)),
          translations: { create: translations },
        },
        select: { id: true },
      });
      await tx.auditLog.create({ data: { ...audit, targetId: id } });
      return id;
    });
  }

  async update(
    id: string,
    data: CollectionUpdateData,
    translations: TranslationData[],
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      const before = await tx.collection.findUniqueOrThrow({
        where: { id },
        select: { slug: true },
      });
      await tx.collection.update({ where: { id }, data });
      if (typeof data.slug === 'string') {
        await recordSlugChange(tx, 'collection', id, before.slug, data.slug);
      }
      for (const translation of translations) {
        const { languageCode, ...fields } = translation;
        await tx.collectionTranslation.upsert({
          where: {
            collectionId_languageCode: { collectionId: id, languageCode },
          },
          create: { collectionId: id, ...translation },
          update: fields,
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  //COMMENT the sequence's next number nobody uses yet: a prefix typed in the CMS may sit ahead of
  //COMMENT it. Past 999 nextval fails (collection_sku_prefix_seq), the service answers 409
  private async nextFreeSkuPrefix(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    for (;;) {
      const [{ code }] = await tx.$queryRaw<[{ code: string }]>`
        SELECT lpad(nextval('collection_sku_prefix_seq')::text, 3, '0') AS "code"`;
      if (!(await this.skuPrefixTaken(code, undefined, tx))) return code;
    }
  }

  // sortOrder = position in the list, 1-based
  async setOrder(ids: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      ...ids.map((id, index) =>
        this.db.collection.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  async delete(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.collection.delete({ where: { id } });
      await dropRedirects(tx, 'collection', id);
      await tx.auditLog.create({ data: audit });
    });
  }
}

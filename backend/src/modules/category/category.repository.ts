import { PrismaService } from '@database/prisma/prisma.service';
import { type IExternalCategory } from '@modules/commerce/commerce-provider.interface';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import {
  claimSlug,
  dropRedirects,
  recordSlugChange,
} from '@modules/slug-redirect/slug-redirect.writes';
import { Injectable } from '@nestjs/common';
import { E_Locale, Prisma } from '@prisma/client';

const ADMIN_INCLUDE = {
  // Enum order: uk first
  translations: { orderBy: { languageCode: 'asc' } },
  image: true,
  externalCategory: true,
  _count: { select: { products: true } },
} satisfies Prisma.CategoryInclude;

export type AdminCategory = Prisma.CategoryGetPayload<{
  include: typeof ADMIN_INCLUDE;
}>;

const EXTERNAL_INCLUDE = {
  category: {
    select: {
      id: true,
      slug: true,
      translations: {
        where: { languageCode: E_Locale.uk },
        select: { title: true },
      },
    },
  },
} satisfies Prisma.ExternalCategoryInclude;

export type ExternalCategoryRow = Prisma.ExternalCategoryGetPayload<{
  include: typeof EXTERNAL_INCLUDE;
}>;

export type PublicCategory = Prisma.CategoryGetPayload<{
  include: { translations: true; image: true };
}>;

export type CategoryCoreData = Omit<
  Prisma.CategoryUncheckedCreateInput,
  'id' | 'translations' | 'createdAt' | 'updatedAt'
>;

export type CategoryTranslationData = Omit<
  Prisma.CategoryTranslationUncheckedCreateInput,
  'categoryId'
>;

export type ImportSummary = {
  total: number;
  added: number;
  missing: number;
};

const ORDER = [{ sortOrder: 'asc' }, { slug: 'asc' }] as const;

@Injectable()
export class CategoryRepository {
  constructor(private readonly db: PrismaService) {}

  findAll(): Promise<AdminCategory[]> {
    return this.db.category.findMany({
      orderBy: [...ORDER],
      include: ADMIN_INCLUDE,
    });
  }

  findById(id: string): Promise<AdminCategory | null> {
    return this.db.category.findUnique({
      where: { id },
      include: ADMIN_INCLUDE,
    });
  }

  //COMMENT only the requested language and the fallback are read
  findActive(locales: E_Locale[]): Promise<PublicCategory[]> {
    return this.db.category.findMany({
      where: { isActive: true },
      orderBy: [...ORDER],
      include: {
        translations: { where: { languageCode: { in: locales } } },
        image: true,
      },
    });
  }

  async mediaExists(id: string): Promise<boolean> {
    return (await this.db.media.count({ where: { id } })) > 0;
  }

  findExternal(id: string) {
    return this.db.externalCategory.findUnique({
      where: { id },
      include: { category: { select: { id: true } } },
    });
  }

  async skuCodeTaken(skuCode: string, exceptId?: string): Promise<boolean> {
    const count = await this.db.category.count({
      where: { skuCode, ...(exceptId && { id: { not: exceptId } }) },
    });
    return count > 0;
  }

  async slugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const count = await this.db.category.count({
      where: { slug, ...(exceptId && { id: { not: exceptId } }) },
    });
    return count > 0;
  }

  countAll(): Promise<number> {
    return this.db.category.count();
  }

  countByIds(ids: string[]): Promise<number> {
    return this.db.category.count({ where: { id: { in: ids } } });
  }

  //COMMENT a new category goes last
  async create(
    data: CategoryCoreData,
    translations: CategoryTranslationData[],
    audit: Omit<IAuditEntry, 'targetId'>,
  ): Promise<string> {
    return this.db.$transaction(async tx => {
      const { _max } = await tx.category.aggregate({
        _max: { sortOrder: true },
      });
      await claimSlug(tx, 'category', data.slug);
      const { id } = await tx.category.create({
        data: {
          ...data,
          sortOrder: (_max.sortOrder ?? 0) + 1,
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
    data: Partial<CategoryCoreData>,
    translations: CategoryTranslationData[],
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      const before = await tx.category.findUniqueOrThrow({
        where: { id },
        select: { slug: true },
      });
      await tx.category.update({ where: { id }, data });
      if (data.slug) {
        await recordSlugChange(tx, 'category', id, before.slug, data.slug);
      }
      for (const translation of translations) {
        const { languageCode, ...fields } = translation;
        await tx.categoryTranslation.upsert({
          where: { categoryId_languageCode: { categoryId: id, languageCode } },
          create: { categoryId: id, ...translation },
          update: fields,
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  // sortOrder = position in the list, 1-based
  async setOrder(ids: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      ...ids.map((id, index) =>
        this.db.category.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  async delete(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.category.delete({ where: { id } });
      await dropRedirects(tx, 'category', id);
      await tx.auditLog.create({ data: audit });
    });
  }

  //COMMENT the mirror rows of these CRM ids that already feed a site category
  async findLinkedExternalIds(
    provider: string,
    externalIds: string[],
  ): Promise<Set<string>> {
    const rows = await this.db.externalCategory.findMany({
      where: {
        provider,
        externalId: { in: externalIds },
        category: { isNot: null },
      },
      select: { externalId: true },
    });
    return new Set(rows.map(row => row.externalId));
  }

  /**
   * Stores a CRM category in the mirror and links the site category to it, in one transaction.
   * The unique link (1:1) refuses a CRM category that feeds another site category (P2002).
   */
  async linkExternal(
    categoryId: string,
    provider: string,
    { externalId, name }: IExternalCategory,
    audit: IAuditEntry,
  ): Promise<void> {
    const now = new Date();
    await this.db.$transaction(async tx => {
      const { id } = await tx.externalCategory.upsert({
        where: { provider_externalId: { provider, externalId } },
        create: { provider, externalId, name, lastSeenAt: now },
        update: { name, lastSeenAt: now, missingAt: null },
        select: { id: true },
      });
      await tx.category.update({
        where: { id: categoryId },
        data: { externalCategoryId: id },
      });
      await tx.auditLog.create({ data: audit });
    });
  }

  //COMMENT the CRM mirror: missing ones last, then by name
  findExternalAll(provider: string): Promise<ExternalCategoryRow[]> {
    return this.db.externalCategory.findMany({
      where: { provider },
      orderBy: [
        { missingAt: { sort: 'desc', nulls: 'first' } },
        { name: 'asc' },
      ],
      include: EXTERNAL_INCLUDE,
    });
  }

  /**
   * Writes a complete CRM list into the mirror: new rows are added, names refreshed, rows the list
   * no longer has get `missing_at` (once). Site categories are never touched. The caller passes
   * only a complete list.
   */
  async importExternal(
    provider: string,
    categories: IExternalCategory[],
    audit: IAuditEntry,
  ): Promise<ImportSummary> {
    const now = new Date();
    const ids = categories.map(c => c.externalId);

    return this.db.$transaction(
      async tx => {
        const before = await tx.externalCategory.count({
          where: { provider, externalId: { in: ids } },
        });
        for (const { externalId, name } of categories) {
          await tx.externalCategory.upsert({
            where: { provider_externalId: { provider, externalId } },
            create: { provider, externalId, name, lastSeenAt: now },
            update: { name, lastSeenAt: now, missingAt: null },
          });
        }
        const { count: missing } = await tx.externalCategory.updateMany({
          where: { provider, externalId: { notIn: ids }, missingAt: null },
          data: { missingAt: now },
        });
        const summary = {
          total: categories.length,
          added: categories.length - before,
          missing,
        };
        await tx.auditLog.create({
          data: { ...audit, meta: { provider, ...summary } },
        });
        return summary;
        // One upsert per category: give a long list more than the default 5 s
      },
      { timeout: 60_000 },
    );
  }
}

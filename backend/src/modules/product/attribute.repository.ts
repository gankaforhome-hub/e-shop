import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
import {
  E_AttributeLevel,
  E_AttributeType,
  E_Locale,
  Prisma,
} from '@prisma/client';

const USAGE = {
  _count: { select: { productValues: true, variantValues: true } },
} as const;

export const ADMIN_ATTRIBUTE_INCLUDE = {
  translations: true,
  values: {
    orderBy: [{ sortOrder: 'asc' }, { valueKey: 'asc' }],
    include: { translations: true, ...USAGE },
  },
  categories: { select: { categoryId: true, sortOrder: true } },
  ...USAGE,
} satisfies Prisma.AttributeInclude;

export type AdminAttributeRow = Prisma.AttributeGetPayload<{
  include: typeof ADMIN_ATTRIBUTE_INCLUDE;
}>;

const PUBLIC_ATTRIBUTE_INCLUDE = {
  translations: true,
  values: {
    orderBy: [{ sortOrder: 'asc' }, { valueKey: 'asc' }],
    include: { translations: true },
  },
  categories: {
    where: { category: { isActive: true } },
    select: { sortOrder: true, category: { select: { slug: true } } },
  },
} satisfies Prisma.AttributeInclude;

export type PublicAttributeRow = Prisma.AttributeGetPayload<{
  include: typeof PUBLIC_ATTRIBUTE_INCLUDE;
}>;

export type Label = { languageCode: E_Locale; text: string };

export interface IAttributeValueData {
  valueKey: string;
  swatch: string | null;
  labels: Label[];
}

export interface IAttributeData {
  key: string;
  type: E_AttributeType;
  level: E_AttributeLevel;
  unit: string | null;
  isFilterable: boolean;
  names: Label[];
  values: IAttributeValueData[];
}

const ORDER = [
  { sortOrder: 'asc' },
  { key: 'asc' },
] satisfies Prisma.AttributeOrderByWithRelationInput[];

/** The attribute dictionary: attributes, their values and the categories that have them. */
@Injectable()
export class AttributeRepository {
  constructor(private readonly db: PrismaService) {}

  findAll(): Promise<AdminAttributeRow[]> {
    return this.db.attribute.findMany({
      orderBy: ORDER,
      include: ADMIN_ATTRIBUTE_INCLUDE,
    });
  }

  findPublic(): Promise<PublicAttributeRow[]> {
    return this.db.attribute.findMany({
      orderBy: ORDER,
      include: PUBLIC_ATTRIBUTE_INCLUDE,
    });
  }

  findByKey(key: string): Promise<AdminAttributeRow | null> {
    return this.db.attribute.findUnique({
      where: { key },
      include: ADMIN_ATTRIBUTE_INCLUDE,
    });
  }

  async create(data: IAttributeData, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      // A new attribute goes last
      const last = await tx.attribute.aggregate({ _max: { sortOrder: true } });
      await tx.attribute.create({
        data: {
          key: data.key,
          type: data.type,
          level: data.level,
          unit: data.unit,
          isFilterable: data.isFilterable,
          sortOrder: (last._max.sortOrder ?? 0) + 1,
          translations: {
            create: data.names.map(n => ({
              languageCode: n.languageCode,
              name: n.text,
            })),
          },
        },
      });
      for (const [index, value] of data.values.entries()) {
        await this.createValueTx(tx, data.key, value, index + 1);
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  async update(
    key: string,
    data: { unit?: string | null; isFilterable?: boolean; names?: Label[] },
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.attribute.update({
        where: { key },
        data: {
          ...(data.unit !== undefined && { unit: data.unit }),
          ...(data.isFilterable !== undefined && {
            isFilterable: data.isFilterable,
          }),
        },
      });
      if (data.names) {
        await tx.attributeTranslation.deleteMany({
          where: { attributeKey: key },
        });
        await tx.attributeTranslation.createMany({
          data: data.names.map(n => ({
            attributeKey: key,
            languageCode: n.languageCode,
            name: n.text,
          })),
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  async delete(key: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.attribute.delete({ where: { key } });
      await tx.auditLog.create({ data: audit });
    });
  }

  //COMMENT sortOrder = 1-based position; the caller checked that every key is there
  async reorder(keys: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      for (const [index, key] of keys.entries()) {
        await tx.attribute.update({
          where: { key },
          data: { sortOrder: index + 1 },
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  async createValue(
    key: string,
    value: IAttributeValueData,
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      const last = await tx.attributeValue.aggregate({
        where: { attributeKey: key },
        _max: { sortOrder: true },
      });
      await this.createValueTx(tx, key, value, (last._max.sortOrder ?? 0) + 1);
      await tx.auditLog.create({ data: audit });
    });
  }

  async updateValue(
    id: string,
    data: { swatch?: string | null; labels?: Label[] },
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      if (data.swatch !== undefined) {
        await tx.attributeValue.update({
          where: { id },
          data: { swatch: data.swatch },
        });
      }
      if (data.labels) {
        await tx.attributeValueTranslation.deleteMany({
          where: { valueId: id },
        });
        await tx.attributeValueTranslation.createMany({
          data: data.labels.map(l => ({
            valueId: id,
            languageCode: l.languageCode,
            label: l.text,
          })),
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  async deleteValue(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.attributeValue.delete({ where: { id } });
      await tx.auditLog.create({ data: audit });
    });
  }

  async reorderValues(ids: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      for (const [index, id] of ids.entries()) {
        await tx.attributeValue.update({
          where: { id },
          data: { sortOrder: index + 1 },
        });
      }
      await tx.auditLog.create({ data: audit });
    });
  }

  findCategory(id: string) {
    return this.db.category.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        attributes: {
          orderBy: { sortOrder: 'asc' },
          select: { attributeKey: true },
        },
      },
    });
  }

  //COMMENT attribute keys that products of the category (or their variants) store, among `keys`
  async keysInUse(categoryId: string, keys: string[]): Promise<string[]> {
    if (keys.length === 0) {
      return [];
    }
    const [product, variant] = await Promise.all([
      this.db.productAttributeValue.findMany({
        where: { attributeKey: { in: keys }, product: { categoryId } },
        distinct: ['attributeKey'],
        select: { attributeKey: true },
      }),
      this.db.variantAttributeValue.findMany({
        where: {
          attributeKey: { in: keys },
          variant: { product: { categoryId } },
        },
        distinct: ['attributeKey'],
        select: { attributeKey: true },
      }),
    ]);
    return [...new Set([...product, ...variant].map(r => r.attributeKey))];
  }

  async setCategoryAttributes(
    categoryId: string,
    keys: string[],
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.categoryAttribute.deleteMany({ where: { categoryId } });
      await tx.categoryAttribute.createMany({
        data: keys.map((attributeKey, index) => ({
          categoryId,
          attributeKey,
          sortOrder: index + 1,
        })),
      });
      await tx.auditLog.create({ data: audit });
    });
  }

  private async createValueTx(
    tx: Prisma.TransactionClient,
    attributeKey: string,
    value: IAttributeValueData,
    sortOrder: number,
  ) {
    await tx.attributeValue.create({
      data: {
        attributeKey,
        valueKey: value.valueKey,
        swatch: value.swatch,
        sortOrder,
        translations: {
          create: value.labels.map(l => ({
            languageCode: l.languageCode,
            label: l.text,
          })),
        },
      },
    });
  }
}

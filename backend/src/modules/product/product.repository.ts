import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import {
  claimSlug,
  dropRedirects,
  recordSlugChange,
} from '@modules/slug-redirect/slug-redirect.writes';
import { Injectable } from '@nestjs/common';
import {
  E_Locale,
  E_MediaFit,
  E_ProductBadge,
  E_ProductStatus,
  Prisma,
} from '@prisma/client';
import { armProductPush } from './crm/crm-push.writes';
import { proposeSku } from './lib/sku';

const VALUE_ORDER = {
  // List values in dictionary order, so a re-save keeps them as they are
  orderBy: [
    { attributeKey: 'asc' },
    { value: { sortOrder: 'asc' } },
    { id: 'asc' },
  ],
} satisfies Prisma.ProductAttributeValueFindManyArgs;

const REF_TRANSLATION = {
  where: { languageCode: E_Locale.uk },
  select: { title: true },
} satisfies Prisma.CategoryTranslationFindManyArgs;

export const ADMIN_PRODUCT_INCLUDE = {
  // Enum order: uk first
  translations: { orderBy: { languageCode: 'asc' } },
  category: {
    select: {
      id: true,
      slug: true,
      skuCode: true,
      translations: REF_TRANSLATION,
    },
  },
  collection: {
    select: {
      id: true,
      slug: true,
      skuPrefix: true,
      translations: REF_TRANSLATION,
    },
  },
  media: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
  attributeValues: { ...VALUE_ORDER, include: { value: true } },
  variants: {
    orderBy: { sortOrder: 'asc' },
    include: {
      attributeValues: { ...VALUE_ORDER, include: { value: true } },
      media: { orderBy: { sortOrder: 'asc' }, select: { mediaId: true } },
    },
  },
} satisfies Prisma.ProductInclude;

export type AdminProduct = Prisma.ProductGetPayload<{
  include: typeof ADMIN_PRODUCT_INCLUDE;
}>;

const LIST_INCLUDE = {
  translations: { where: { languageCode: E_Locale.uk } },
  category: ADMIN_PRODUCT_INCLUDE.category,
  collection: ADMIN_PRODUCT_INCLUDE.collection,
  media: { orderBy: { sortOrder: 'asc' }, take: 1, include: { media: true } },
  variants: {
    orderBy: { sortOrder: 'asc' },
    select: { sku: true, price: true, isActive: true },
  },
} satisfies Prisma.ProductInclude;

export type AdminProductListRow = Prisma.ProductGetPayload<{
  include: typeof LIST_INCLUDE;
}>;

const PUBLIC_PRODUCT_INCLUDE = {
  translations: { orderBy: { languageCode: 'asc' } },
  category: { select: { slug: true } },
  collection: { select: { slug: true } },
  media: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
  attributeValues: { ...VALUE_ORDER, include: { value: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      attributeValues: {
        ...VALUE_ORDER,
        include: {
          attribute: { include: { translations: true } },
          value: { include: { translations: true } },
        },
      },
      media: { orderBy: { sortOrder: 'asc' }, select: { mediaId: true } },
    },
  },
} satisfies Prisma.ProductInclude;

export type PublicProduct = Prisma.ProductGetPayload<{
  include: typeof PUBLIC_PRODUCT_INCLUDE;
}>;

/** An attribute row ready to store: exactly one of the value fields is set. */
export type AttributeValueData = {
  attributeKey: string;
  valueId?: string;
  numberValue?: number;
  boolValue?: boolean;
};

/** A row of the "Details" block (`product_translations.characteristics`). */
export type ProductCharacteristic = {
  key?: string;
  name: string;
  value: string;
};

export type ProductTranslationData = {
  languageCode: E_Locale;
  title: string;
  description: string;
  characteristics: ProductCharacteristic[];
  care: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type VariantData = {
  // Missing: a new variant (its SKU comes from the counters)
  id?: string;
  price: number;
  compareAtPrice: number | null;
  isActive: boolean;
  allowPreorder: boolean;
  preorderUntil: Date | null;
  stock: number;
  weightGrams: number | null;
  // Missing: a locked variant keeps its attributes
  attributes?: AttributeValueData[];
  mediaIds: string[];
};

export type ProductCoreData = {
  slug: string;
  status: E_ProductStatus;
  categoryId: string;
  collectionId: string;
  badges: E_ProductBadge[];
};

export type ProductWrite = {
  core: Partial<ProductCoreData>;
  translations: ProductTranslationData[];
  media?: { mediaId: string; objectFit: E_MediaFit }[];
  attributes?: AttributeValueData[];
  // Missing: variants stay as they are
  variants?: VariantData[];
  // A new category: stored attributes it doesn't have are dropped
  keepAttributeKeys?: string[];
};

export type ProductListFilter = {
  search?: string;
  categoryId?: string;
  collectionId?: string;
  status?: E_ProductStatus;
  page: number;
  pageSize: number;
};

/** The product can't be published as it is; `issues` name what is missing. */
export class ProductNotPublishableError extends Error {
  constructor(readonly issues: string[]) {
    super(`The product can not be published: ${issues.join(', ')}`);
  }
}

type Tx = Prisma.TransactionClient;

@Injectable()
export class ProductRepository {
  constructor(private readonly db: PrismaService) {}

  findById(id: string): Promise<AdminProduct | null> {
    return this.db.product.findUnique({
      where: { id },
      include: ADMIN_PRODUCT_INCLUDE,
    });
  }

  async findList({
    search,
    categoryId,
    collectionId,
    status,
    page,
    pageSize,
  }: ProductListFilter): Promise<{
    rows: AdminProductListRow[];
    total: number;
  }> {
    const where: Prisma.ProductWhereInput = {
      categoryId,
      collectionId,
      status,
      ...(search && {
        OR: [
          {
            translations: {
              some: { title: { contains: search, mode: 'insensitive' } },
            },
          },
          { slug: { contains: search.toLowerCase() } },
          {
            variants: { some: { sku: { contains: search.toUpperCase() } } },
          },
        ],
      }),
    };
    const [rows, total] = await this.db.$transaction([
      this.db.product.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: LIST_INCLUDE,
      }),
      this.db.product.count({ where }),
    ]);
    return { rows, total };
  }

  //COMMENT what the storefront may show: published, its category and collection visible, newest first
  findPublished(): Promise<PublicProduct[]> {
    return this.db.product.findMany({
      where: {
        status: E_ProductStatus.PUBLISHED,
        category: { isActive: true },
        collection: { isActive: true },
        variants: { some: { isActive: true } },
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      include: PUBLIC_PRODUCT_INCLUDE,
    });
  }

  //COMMENT the attributes a category's products have, with their values
  findCategoryAttributes(categoryId: string) {
    return this.db.attribute.findMany({
      where: { categories: { some: { categoryId } } },
      include: { values: { select: { id: true, valueKey: true } } },
    });
  }

  findCategory(id: string) {
    return this.db.category.findUnique({
      where: { id },
      select: { id: true, skuCode: true },
    });
  }

  findCollection(id: string) {
    return this.db.collection.findUnique({
      where: { id },
      select: { id: true },
    });
  }

  async slugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const count = await this.db.product.count({
      where: { slug, ...(exceptId && { id: { not: exceptId } }) },
    });
    return count > 0;
  }

  //COMMENT SKUs of other products among these
  async findTakenSkus(
    skus: string[],
    exceptProductId?: string,
  ): Promise<string[]> {
    if (skus.length === 0) return [];
    const rows = await this.db.productVariant.findMany({
      where: {
        sku: { in: skus },
        ...(exceptProductId && { productId: { not: exceptProductId } }),
      },
      select: { sku: true },
    });
    return rows.map(row => row.sku);
  }

  async countMedia(ids: string[]): Promise<number> {
    return this.db.media.count({ where: { id: { in: ids } } });
  }

  async create(
    core: ProductCoreData,
    write: Omit<ProductWrite, 'core'>,
    audit: Omit<IAuditEntry, 'targetId'>,
    /** The CRM to push the product to (outbox in this transaction); none without a CRM */
    crmProvider?: string,
  ): Promise<string> {
    return this.db.$transaction(async tx => {
      await claimSlug(tx, 'product', core.slug);
      const skuSequence = await this.nextProductNumber(tx, core.collectionId);
      const { id } = await tx.product.create({
        data: {
          ...core,
          skuSequence,
          publishedAt:
            core.status === E_ProductStatus.PUBLISHED ? new Date() : null,
        },
        select: { id: true },
      });
      await this.writeContent(tx, id, write);
      await this.assertPublishable(tx, id);
      if (crmProvider) await armProductPush(tx, crmProvider, id);
      await tx.auditLog.create({ data: { ...audit, targetId: id } });
      return id;
    });
  }

  async update(
    id: string,
    write: ProductWrite,
    audit: IAuditEntry,
    crmProvider?: string,
  ): Promise<void> {
    await this.db.$transaction(async tx => {
      const before = await tx.product.findUniqueOrThrow({
        where: { id },
        select: { slug: true, collectionId: true, publishedAt: true },
      });
      const { core } = write;
      if (core.slug) {
        await recordSlugChange(tx, 'product', id, before.slug, core.slug);
      }
      // Another collection: the product gets that collection's next number
      const skuSequence =
        core.collectionId && core.collectionId !== before.collectionId
          ? await this.nextProductNumber(tx, core.collectionId)
          : undefined;
      await tx.product.update({
        where: { id },
        data: {
          ...core,
          skuSequence,
          ...(core.status === E_ProductStatus.PUBLISHED &&
            !before.publishedAt && { publishedAt: new Date() }),
        },
      });
      if (write.keepAttributeKeys) {
        await tx.productAttributeValue.deleteMany({
          where: {
            productId: id,
            attributeKey: { notIn: write.keepAttributeKeys },
          },
        });
        await tx.variantAttributeValue.deleteMany({
          where: {
            variant: { productId: id },
            attributeKey: { notIn: write.keepAttributeKeys },
          },
        });
      }
      await this.writeContent(tx, id, write);
      await this.assertPublishable(tx, id);
      if (crmProvider) await armProductPush(tx, crmProvider, id);
      await tx.auditLog.create({ data: audit });
    });
  }

  async delete(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction(async tx => {
      await tx.product.delete({ where: { id } });
      await dropRedirects(tx, 'product', id);
      await tx.auditLog.create({ data: audit });
    });
  }

  // Atomic: concurrent products of one collection never share a number; 999 is the CHECK limit
  private async nextProductNumber(
    tx: Tx,
    collectionId: string,
  ): Promise<number> {
    const { productSkuCounter } = await tx.collection.update({
      where: { id: collectionId },
      data: { productSkuCounter: { increment: 1 } },
      select: { productSkuCounter: true },
    });
    return productSkuCounter;
  }

  private async writeContent(
    tx: Tx,
    productId: string,
    { translations, media, attributes, variants }: Omit<ProductWrite, 'core'>,
  ) {
    for (const { languageCode, ...fields } of translations) {
      await tx.productTranslation.upsert({
        where: { productId_languageCode: { productId, languageCode } },
        create: { productId, languageCode, ...fields },
        update: fields,
      });
    }

    if (media) {
      await tx.productMedia.deleteMany({ where: { productId } });
      await tx.productMedia.createMany({
        data: media.map((m, index) => ({ productId, ...m, sortOrder: index })),
      });
      // A variant shows only images of the product gallery
      await tx.variantMedia.deleteMany({
        where: {
          variant: { productId },
          mediaId: { notIn: media.map(m => m.mediaId) },
        },
      });
    }

    if (attributes) {
      await tx.productAttributeValue.deleteMany({ where: { productId } });
      await tx.productAttributeValue.createMany({
        data: attributes.map(a => ({ productId, ...a })),
      });
    }

    if (variants) {
      await this.writeVariants(tx, productId, variants);
    }
  }

  private async writeVariants(
    tx: Tx,
    productId: string,
    variants: VariantData[],
  ) {
    const keptIds = variants.flatMap(v => (v.id ? [v.id] : []));
    await tx.productVariant.deleteMany({
      where: { productId, id: { notIn: keptIds } },
    });

    for (const [
      index,
      { id, sku, attributes, mediaIds, ...fields },
    ] of variants.entries()) {
      const data = { ...fields, sortOrder: index };
      let variantId: string;
      if (id) {
        await tx.productVariant.update({
          where: { id },
          data: { ...data, ...(sku && { sku }) },
        });
        variantId = id;
      } else {
        ({ id: variantId } = await tx.productVariant.create({
          data: {
            ...data,
            productId,
            sku: sku ?? (await this.proposeSku(tx, productId)),
          },
          select: { id: true },
        }));
      }

      if (attributes) {
        await tx.variantAttributeValue.deleteMany({ where: { variantId } });
        await tx.variantAttributeValue.createMany({
          data: attributes.map(a => ({ variantId, ...a })),
        });
      }
      await tx.variantMedia.deleteMany({ where: { variantId } });
      await tx.variantMedia.createMany({
        data: mediaIds.map((mediaId, order) => ({
          variantId,
          mediaId,
          sortOrder: order,
        })),
      });
    }
  }

  // The service checks first that the category has a SKU code; 99 is the CHECK limit
  private async proposeSku(tx: Tx, productId: string): Promise<string> {
    const product = await tx.product.update({
      where: { id: productId },
      data: { variantSkuCounter: { increment: 1 } },
      select: {
        skuSequence: true,
        variantSkuCounter: true,
        category: { select: { skuCode: true } },
        collection: { select: { skuPrefix: true } },
      },
    });
    return proposeSku({
      collectionPrefix: product.collection.skuPrefix,
      categoryCode: product.category.skuCode ?? '',
      productNumber: product.skuSequence,
      variantNumber: product.variantSkuCounter,
    });
  }

  //COMMENT checked on the saved state inside the transaction, so a failed check stores nothing
  private async assertPublishable(tx: Tx, id: string) {
    const product = await tx.product.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        category: { select: { isActive: true } },
        collection: { select: { isActive: true } },
        translations: {
          where: { languageCode: E_Locale.uk },
          select: { title: true },
        },
        _count: {
          select: { media: true, variants: { where: { isActive: true } } },
        },
      },
    });
    if (product.status !== E_ProductStatus.PUBLISHED) return;
    const issues = [
      product.translations.length === 0 && 'no Ukrainian texts',
      product._count.media === 0 && 'no image',
      product._count.variants === 0 && 'no active variant',
      !product.category.isActive && 'the category is hidden',
      !product.collection.isActive && 'the collection is hidden',
    ].filter((issue): issue is string => !!issue);
    if (issues.length > 0) {
      throw new ProductNotPublishableError(issues);
    }
  }
}

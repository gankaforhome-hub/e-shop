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
import { ON_SITE, SITE_LINK } from './lib/sales-channels';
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

//COMMENT a product's sales channels in the CMS order of the channels
const PRODUCT_CHANNELS = {
  orderBy: [{ channel: { sortOrder: 'asc' } }, { channel: { name: 'asc' } }],
  select: { channel: { select: { id: true, key: true, name: true } } },
} satisfies Prisma.ProductSalesChannelFindManyArgs;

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
  recommendations: {
    orderBy: { sortOrder: 'asc' },
    select: { recommendedId: true },
  },
  salesChannels: PRODUCT_CHANNELS,
} satisfies Prisma.ProductInclude;

export type AdminProduct = Prisma.ProductGetPayload<{
  include: typeof ADMIN_PRODUCT_INCLUDE;
}>;

const LIST_INCLUDE = {
  translations: { where: { languageCode: E_Locale.uk } },
  _count: {
    select: { translations: { where: { languageCode: E_Locale.en } } },
  },
  category: ADMIN_PRODUCT_INCLUDE.category,
  collection: ADMIN_PRODUCT_INCLUDE.collection,
  media: { orderBy: { sortOrder: 'asc' }, take: 1, include: { media: true } },
  variants: {
    orderBy: { sortOrder: 'asc' },
    select: {
      sku: true,
      price: true,
      isActive: true,
      stock: true,
      crmReserved: true,
      reserved: true,
      allowPreorder: true,
    },
  },
  salesChannels: PRODUCT_CHANNELS,
} satisfies Prisma.ProductInclude;

export type AdminProductListRow = Prisma.ProductGetPayload<{
  include: typeof LIST_INCLUDE;
}>;

/**
 * `<collection 3>-<category 2>-<product 3>-<variant 2>`; group 1 = the variant number. Letter
 * category codes (2–3 capitals) are the old shape, still carried by SKUs sent to the CRM.
 */
const STANDARD_SKU = /^\d{3}-(?:\d{2}|[A-Z]{2,3})-\d{3}-(\d{2})$/;

/** The CMS order; equal positions (two products created at once) put the newest first. */
const PRODUCT_ORDER = [
  { sortOrder: 'asc' },
  { createdAt: 'desc' },
  { id: 'asc' },
] satisfies Prisma.ProductOrderByWithRelationInput[];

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
  homeFeatured: { select: { sortOrder: true } },
  recommendations: {
    orderBy: { sortOrder: 'asc' },
    select: { recommendedId: true },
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
  newUntil: Date | null;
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
  // "You may also like" picked by hand, ordered; missing: kept
  recommendedIds?: string[];
  // Sales channels, the site included; missing: kept
  channelIds?: string[];
};

export type ProductListFilter = {
  search?: string;
  categoryId?: string;
  collectionId?: string;
  status?: E_ProductStatus;
  badge?: E_ProductBadge | 'PRE_ORDER';
  missing?: 'en';
  channelId?: string;
  // Products without a CRM card (never sent, first push failed, deleted in the CRM)
  crm?: 'missing';
  crmProvider?: string;
  sort?: 'updated' | 'created' | 'title' | 'sku' | 'price';
  dir?: 'asc' | 'desc';
  page: number;
  pageSize: number;
};

//COMMENT sort keys of the CMS list that live in other tables (Prisma can't order by a to-many field)
const LIST_SORT_SQL = {
  title: Prisma.sql`(SELECT lower(t."title") FROM "product_translations" t
    WHERE t."product_id" = p."id" AND t."language_code" = 'uk')`,
  sku: Prisma.sql`(SELECT v."sku" FROM "product_variants" v
    WHERE v."product_id" = p."id" ORDER BY v."sort_order" LIMIT 1)`,
  price: Prisma.sql`(SELECT min(v."price") FROM "product_variants" v
    WHERE v."product_id" = p."id" AND v."is_active")`,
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
    badge,
    missing,
    channelId,
    crm,
    crmProvider,
    sort = 'updated',
    dir,
    page,
    pageSize,
  }: ProductListFilter): Promise<{
    rows: AdminProductListRow[];
    total: number;
  }> {
    const preorderIds =
      badge === 'PRE_ORDER' ? await this.findPreorderIds() : undefined;
    const linkedIds =
      crm === 'missing' && crmProvider
        ? await this.findCrmLinkedIds(crmProvider)
        : undefined;
    const where: Prisma.ProductWhereInput = {
      categoryId,
      collectionId,
      status,
      ...(channelId && { salesChannels: { some: { channelId } } }),
      ...((preorderIds || linkedIds) && {
        id: {
          ...(preorderIds && { in: preorderIds }),
          ...(linkedIds && { notIn: linkedIds }),
        },
      }),
      ...(badge && badge !== 'PRE_ORDER' && { badges: { has: badge } }),
      ...(missing && {
        translations: { none: { languageCode: E_Locale[missing] } },
      }),
      // NEW past its end is no longer shown, so it doesn't count (AND: search owns OR)
      ...(badge === E_ProductBadge.NEW && {
        AND: [{ OR: [{ newUntil: null }, { newUntil: { gt: new Date() } }] }],
      }),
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
    const direction =
      dir ?? (sort === 'updated' || sort === 'created' ? 'desc' : 'asc');
    const skip = (page - 1) * pageSize;

    if (sort === 'updated' || sort === 'created') {
      const [rows, total] = await this.db.$transaction([
        this.db.product.findMany({
          where,
          orderBy: [
            { [sort === 'updated' ? 'updatedAt' : 'createdAt']: direction },
            { id: 'asc' },
          ],
          skip,
          take: pageSize,
          include: LIST_INCLUDE,
        }),
        this.db.product.count({ where }),
      ]);
      return { rows, total };
    }

    // Filter with Prisma, order the matching ids in SQL, then read that page
    const ids = (
      await this.db.product.findMany({ where, select: { id: true } })
    ).map(row => row.id);
    if (ids.length === 0) {
      return { rows: [], total: 0 };
    }
    const ordered = await this.db.$queryRaw<{ id: string }[]>`
      SELECT p."id" FROM "products" p
      WHERE p."id" = ANY(${ids}::text[])
      ORDER BY ${LIST_SORT_SQL[sort]} ${direction === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`} NULLS LAST,
        p."id"
      LIMIT ${pageSize} OFFSET ${skip}`;
    const pageIds = ordered.map(row => row.id);
    const rows = await this.db.product.findMany({
      where: { id: { in: pageIds } },
      include: LIST_INCLUDE,
    });
    const position = new Map(pageIds.map((id, index) => [id, index]));
    rows.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
    return { rows, total: ids.length };
  }

  //COMMENT products the storefront marks "pre-order" (ProductService): no active variant available,
  //COMMENT one of them open for pre-order (which implies an active variant)
  private async findPreorderIds(): Promise<string[]> {
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT p."id" FROM "products" p
      WHERE EXISTS (
          SELECT 1 FROM "product_variants" v
          WHERE v."product_id" = p."id" AND v."is_active" AND v."allow_preorder")
        AND NOT EXISTS (
          SELECT 1 FROM "product_variants" v
          WHERE v."product_id" = p."id" AND v."is_active"
            AND v."stock" - v."crm_reserved" - v."reserved" > 0)`;
    return rows.map(row => row.id);
  }

  //COMMENT products that have a card in the CRM (the push links it in `external_refs`)
  private async findCrmLinkedIds(provider: string): Promise<string[]> {
    const refs = await this.db.externalRef.findMany({
      where: { provider, entityType: 'product' },
      select: { entityId: true },
    });
    return refs.map(ref => ref.entityId);
  }

  //COMMENT what the storefront may show: published for the site, its category and collection visible,
  //COMMENT in the CMS order
  findPublished(): Promise<PublicProduct[]> {
    return this.db.product.findMany({
      where: {
        status: E_ProductStatus.PUBLISHED,
        ...ON_SITE,
        category: { isActive: true },
        collection: { isActive: true },
        variants: { some: { isActive: true } },
      },
      orderBy: PRODUCT_ORDER,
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
      // A new product goes first (positions may go below 1 until the next saved order)
      const first = await tx.product.aggregate({ _min: { sortOrder: true } });
      const { id } = await tx.product.create({
        data: {
          ...core,
          skuSequence,
          sortOrder: (first._min.sortOrder ?? 1) - 1,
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
        select: {
          slug: true,
          categoryId: true,
          collectionId: true,
          publishedAt: true,
        },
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
      const moved =
        (core.categoryId && core.categoryId !== before.categoryId) ||
        skuSequence !== undefined;
      if (moved) await this.rebuildSkus(tx, id);
      await this.assertPublishable(tx, id);
      if (crmProvider) await armProductPush(tx, crmProvider, id);
      await tx.auditLog.create({ data: audit });
    });
  }

  //COMMENT the product moved to another category or collection: SKUs not yet sent to the CRM follow
  //COMMENT it (the CRM can't change a sent one). A variant keeps its number when its SKU has the
  //COMMENT standard shape; any other (e.g. an imported) SKU gets the next number.
  private async rebuildSkus(tx: Tx, productId: string) {
    const product = await tx.product.findUniqueOrThrow({
      where: { id: productId },
      select: {
        skuSequence: true,
        category: { select: { skuCode: true } },
        collection: { select: { skuPrefix: true } },
        variants: {
          where: { skuLockedAt: null },
          orderBy: { sortOrder: 'asc' },
          select: { id: true, sku: true },
        },
      },
    });
    const categoryCode = product.category.skuCode;
    for (const variant of product.variants) {
      const kept = STANDARD_SKU.exec(variant.sku)?.[1];
      const sku = kept
        ? proposeSku({
            collectionPrefix: product.collection.skuPrefix,
            categoryCode,
            productNumber: product.skuSequence,
            variantNumber: Number(kept),
          })
        : await this.proposeSku(tx, productId);
      if (sku !== variant.sku) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { sku },
        });
        // Favorites store the SKU (no FK yet): they follow the variant
        await tx.customerFavorite.updateMany({
          where: { sku: variant.sku },
          data: { sku },
        });
      }
    }
  }

  //COMMENT every product (any status) in the CMS order, for the drag-and-drop list
  findOrdered(): Promise<AdminProductListRow[]> {
    return this.db.product.findMany({
      orderBy: PRODUCT_ORDER,
      include: LIST_INCLUDE,
    });
  }

  countAll(): Promise<number> {
    return this.db.product.count();
  }

  countByIds(ids: string[]): Promise<number> {
    return this.db.product.count({ where: { id: { in: ids } } });
  }

  // sortOrder = position in the list, 1-based; updatedAt stays (the list order is not an edit)
  async setOrder(ids: string[], audit: IAuditEntry): Promise<void> {
    //COMMENT one statement and no Prisma update: @updatedAt would mark every product as changed
    await this.db.$transaction([
      this.db.$executeRaw`
        UPDATE "products" AS p
        SET "sort_order" = o.position
        FROM unnest(${ids}::text[]) WITH ORDINALITY AS o(id, position)
        WHERE p."id" = o.id`,
      this.db.auditLog.create({ data: audit }),
    ]);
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
    {
      translations,
      media,
      attributes,
      variants,
      recommendedIds,
      channelIds,
    }: Omit<ProductWrite, 'core'>,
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

    if (recommendedIds) {
      await tx.productRecommendation.deleteMany({ where: { productId } });
      await tx.productRecommendation.createMany({
        data: recommendedIds.map((recommendedId, index) => ({
          productId,
          recommendedId,
          sortOrder: index,
        })),
      });
    }

    if (channelIds) {
      await tx.productSalesChannel.deleteMany({ where: { productId } });
      await tx.productSalesChannel.createMany({
        data: channelIds.map(channelId => ({ productId, channelId })),
      });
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
      { id, attributes, mediaIds, ...fields },
    ] of variants.entries()) {
      const data = { ...fields, sortOrder: index };
      let variantId: string;
      if (id) {
        await tx.productVariant.update({
          where: { id },
          data,
        });
        variantId = id;
      } else {
        ({ id: variantId } = await tx.productVariant.create({
          data: {
            ...data,
            productId,
            sku: await this.proposeSku(tx, productId),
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

  // 99 is the CHECK limit of the variant counter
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
      categoryCode: product.category.skuCode,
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
        salesChannels: SITE_LINK,
        category: { select: { isActive: true } },
        collection: { select: { isActive: true } },
        translations: { select: { languageCode: true } },
        _count: {
          select: { media: true, variants: { where: { isActive: true } } },
        },
      },
    });
    if (product.status !== E_ProductStatus.PUBLISHED) return;
    const has = (locale: E_Locale) =>
      product.translations.some(t => t.languageCode === locale);
    //COMMENT a product off the site needs what the CRM shows: uk texts and something to sell
    const onSite = product.salesChannels.length > 0;
    const issues = [
      !has(E_Locale.uk) && 'no Ukrainian texts',
      //COMMENT a draft may wait for its translation; a published product has both languages
      onSite && !has(E_Locale.en) && 'no English texts',
      onSite && product._count.media === 0 && 'no image',
      product._count.variants === 0 && 'no active variant',
      onSite && !product.category.isActive && 'the category is hidden',
      onSite && !product.collection.isActive && 'the collection is hidden',
    ].filter((issue): issue is string => !!issue);
    if (issues.length > 0) {
      throw new ProductNotPublishableError(issues);
    }
  }
}

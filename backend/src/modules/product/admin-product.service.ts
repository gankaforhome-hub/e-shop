import { isPrismaError } from '@common/utils';
import {
  COMMERCE_PROVIDER_TOKEN,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import { MediaService } from '@modules/media/media.service';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  E_AttributeLevel,
  E_AttributeType,
  E_MediaFit,
  E_ProductStatus,
} from '@prisma/client';
import {
  AdminProductListQueryDto,
  AttributeValueDto,
  CreateProductDto,
  ProductOrderDto,
  ProductTranslationDto,
  UpdateProductDto,
  VariantDto,
} from './dto/product.dto';
import {
  AdminProductListItem,
  AdminProductListResponse,
  AdminProductOrderResponse,
  AdminProductResponse,
  AdminVariantResponse,
  ProductCrmResponse,
} from './product.responses';
import { CrmPushRepository } from './crm/crm-push.repository';
import { SalesChannelRepository } from './sales-channel.repository';
import { getAvailability } from './lib/availability';
import { SITE_CHANNEL_KEY } from './lib/sales-channels';
import { type StoredValue, toAttributeResponses } from './lib/attribute-values';
import {
  type AdminProduct,
  type AdminProductListRow,
  type AttributeValueData,
  type ProductCharacteristic,
  ProductNotPublishableError,
  ProductRepository,
  type ProductTranslationData,
  type ProductWrite,
  type VariantData,
} from './product.repository';

export interface IProductActor {
  actorId: string;
  ip: string;
}

type CategoryAttributes = Awaited<
  ReturnType<ProductRepository['findCategoryAttributes']>
>;

const toTranslationData = ({
  characteristics,
  care,
  metaTitle,
  metaDescription,
  ...texts
}: ProductTranslationDto): ProductTranslationData => ({
  ...texts,
  characteristics: characteristics ?? [],
  care: care?.trim() || null,
  metaTitle: metaTitle || null,
  metaDescription: metaDescription || null,
});

const isOnSite = (links: { channel: { key: string | null } }[]) =>
  links.some(link => link.channel.key === SITE_CHANNEL_KEY);

// Same attribute values, whatever the order: the identity of a variant inside its product
const signature = (values: AttributeValueData[]) =>
  values
    .map(v => `${v.attributeKey}=${v.valueId ?? v.numberValue ?? v.boolValue}`)
    .sort()
    .join('|');

@Injectable()
export class AdminProductService {
  constructor(
    private readonly repository: ProductRepository,
    private readonly mediaService: MediaService,
    private readonly revalidation: RevalidationService,
    private readonly crm: CrmPushRepository,
    private readonly salesChannels: SalesChannelRepository,
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly provider: ICommerceProvider | null,
  ) {}

  async findList(
    query: AdminProductListQueryDto,
  ): Promise<AdminProductListResponse> {
    const { rows, total } = await this.repository.findList({
      ...query,
      crmProvider: this.provider?.name,
    });
    return {
      items: rows.map(row => this.toListItem(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async findOrder(): Promise<AdminProductOrderResponse> {
    const rows = await this.repository.findOrdered();
    return { items: rows.map(row => this.toListItem(row)) };
  }

  //COMMENT the whole list in its new order: a stale list (someone added or removed a
  //COMMENT product meanwhile) is refused instead of leaving gaps
  async setOrder(
    { ids }: ProductOrderDto,
    actor: IProductActor,
  ): Promise<void> {
    const total = await this.repository.countAll();
    if (
      ids.length !== total ||
      (await this.repository.countByIds(ids)) !== total
    ) {
      throw new BadRequestException('ids must list every product exactly once');
    }
    await this.repository.setOrder(ids, {
      ...actor,
      action: 'product.reorder',
      meta: { count: ids.length },
    });
    this.notifyStorefront();
  }

  private toListItem(row: AdminProductListRow): AdminProductListItem {
    const prices = row.variants.filter(v => v.isActive).map(v => v.price);
    return {
      id: row.id,
      slug: row.slug,
      status: row.status,
      showOnSite: isOnSite(row.salesChannels),
      channels: row.salesChannels.map(c => c.channel),
      title: row.translations[0]?.title ?? null,
      hasEnglish: row._count.translations > 0,
      image: row.media[0]
        ? this.mediaService.toResponse(row.media[0].media)
        : null,
      category: this.toCategoryRef(row.category),
      collection: this.toCollectionRef(row.collection),
      skus: row.variants.map(v => v.sku),
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      availability: getAvailability(row.variants),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findOne(id: string): Promise<AdminProductResponse> {
    return this.respond(await this.getOrThrow(id));
  }

  /** "Send again": queues the push at once (after a failure, or to resend unchanged data). */
  async pushToCrm(
    id: string,
    actor: IProductActor,
  ): Promise<AdminProductResponse> {
    if (!this.provider) {
      throw new ServiceUnavailableException('No CRM is configured');
    }
    const product = await this.getOrThrow(id);
    const armed = await this.crm.rearm(this.provider.name, id, {
      ...actor,
      action: 'product.crm_push',
      targetId: id,
      meta: { slug: product.slug },
    });
    if (!armed) {
      throw new BadRequestException(
        'Nothing to send: the product is archived or has no active variant',
      );
    }
    return this.respond(product);
  }

  async create(
    dto: CreateProductDto,
    actor: IProductActor,
  ): Promise<AdminProductResponse> {
    const category = await this.getCategory(dto.categoryId);
    await this.getCollection(dto.collectionId);
    await this.assertUniqueSlug(dto.slug);
    const media = await this.resolveMedia(dto.media ?? []);
    const attributes = await this.repository.findCategoryAttributes(
      category.id,
    );
    const variants = await this.resolveVariants(dto.variants ?? [], {
      attributes,
      mediaIds: media.map(m => m.mediaId),
      stored: [],
    });

    const id = await this.repository
      .create(
        {
          slug: dto.slug,
          status: dto.status ?? E_ProductStatus.DRAFT,
          categoryId: category.id,
          collectionId: dto.collectionId,
          badges: dto.badges ?? [],
          newUntil: dto.newUntil ? new Date(dto.newUntil) : null,
        },
        {
          translations: dto.translations.map(toTranslationData),
          media,
          attributes: this.resolveAttributes(
            dto.attributes ?? [],
            attributes,
            E_AttributeLevel.PRODUCT,
          ),
          variants,
          recommendedIds: await this.resolveRecommendations(dto.recommendedIds),
          channelIds: await this.resolveChannels(dto.channelIds),
        },
        {
          ...actor,
          action: 'product.create',
          // SKUs are built inside the transaction
          meta: { slug: dto.slug, variants: variants.length },
        },
        this.provider?.name,
      )
      .catch(error => this.rethrow(error));
    const product = await this.getOrThrow(id);
    this.notifyStorefront(product.slug);
    return this.respond(product);
  }

  async update(
    id: string,
    dto: UpdateProductDto,
    actor: IProductActor,
  ): Promise<AdminProductResponse> {
    const current = await this.getOrThrow(id);
    for (const key of [
      'slug',
      'status',
      'categoryId',
      'collectionId',
      'badges',
      'recommendedIds',
      'channelIds',
    ] as const) {
      if (dto[key] === null) {
        throw new BadRequestException(`${key} can not be null`);
      }
    }
    const categoryChanged =
      !!dto.categoryId && dto.categoryId !== current.categoryId;
    const category = await this.getCategory(
      dto.categoryId ?? current.categoryId,
    );
    if (dto.collectionId && dto.collectionId !== current.collectionId) {
      await this.getCollection(dto.collectionId);
    }
    if (dto.slug && dto.slug !== current.slug) {
      await this.assertUniqueSlug(dto.slug, id);
    }
    const attributes = await this.repository.findCategoryAttributes(
      category.id,
    );
    if (categoryChanged && current.variants.some(v => v.skuLockedAt)) {
      // The CRM keeps the attributes of a sent variant; another category would drop them
      const kept = new Set(attributes.map(a => a.key));
      const lost = current.variants
        .filter(v => v.skuLockedAt)
        .some(v => v.attributeValues.some(a => !kept.has(a.attributeKey)));
      if (lost) {
        throw new ConflictException(
          'A variant sent to the CRM has attributes the new category lacks',
        );
      }
    }

    const media = dto.media && (await this.resolveMedia(dto.media));
    const variants =
      dto.variants &&
      (await this.resolveVariants(dto.variants, {
        attributes,
        mediaIds: (media ?? current.media).map(m => m.mediaId),
        stored: current.variants,
      }));

    const write: ProductWrite = {
      core: {
        slug: dto.slug,
        status: dto.status,
        categoryId: dto.categoryId,
        collectionId: dto.collectionId,
        badges: dto.badges,
        // Missing: kept; null: no end
        newUntil:
          dto.newUntil === undefined
            ? undefined
            : dto.newUntil
              ? new Date(dto.newUntil)
              : null,
      },
      translations: (dto.translations ?? []).map(toTranslationData),
      media,
      attributes:
        dto.attributes &&
        this.resolveAttributes(
          dto.attributes,
          attributes,
          E_AttributeLevel.PRODUCT,
        ),
      variants,
      keepAttributeKeys: categoryChanged
        ? attributes.map(a => a.key)
        : undefined,
      recommendedIds: await this.resolveRecommendations(dto.recommendedIds, id),
      channelIds: await this.resolveChannels(dto.channelIds),
    };
    await this.repository
      .update(
        id,
        write,
        {
          ...actor,
          action: 'product.update',
          targetId: id,
          meta: {
            fields: Object.keys(dto),
            languages: (dto.translations ?? []).map(t => t.languageCode),
          },
        },
        this.provider?.name,
      )
      .catch(error => this.rethrow(error));

    const product = await this.getOrThrow(id);
    this.notifyStorefront(product.slug, current.slug);
    return this.respond(product);
  }

  /**
   * Only a product that was never published and has nothing in the CRM: orders, favorites and the
   * CRM point at its SKUs. Otherwise it is archived (status ARCHIVED).
   */
  async remove(id: string, actor: IProductActor): Promise<void> {
    const product = await this.getOrThrow(id);
    const inCrm =
      !!this.provider && (await this.crm.hasProductRef(this.provider.name, id));
    if (
      product.publishedAt ||
      inCrm ||
      product.variants.some(v => v.skuLockedAt)
    ) {
      throw new ConflictException(
        'A product that was published or sent to the CRM can only be archived',
      );
    }
    await this.repository
      .delete(id, {
        ...actor,
        action: 'product.delete',
        targetId: id,
        meta: { slug: product.slug, skus: product.variants.map(v => v.sku) },
      })
      .catch(error => this.rethrow(error));
    this.notifyStorefront(product.slug);
  }

  //COMMENT products picked for "You may also like": they must exist and never be the product itself.
  //COMMENT A hidden or unpublished one may stay listed: the storefront skips it until it shows
  private async resolveRecommendations(
    ids: string[] | null | undefined,
    productId?: string,
  ): Promise<string[] | undefined> {
    if (!ids) return undefined;
    if (productId && ids.includes(productId)) {
      throw new BadRequestException(
        'recommendedIds: a product can not recommend itself',
      );
    }
    if ((await this.repository.countByIds(ids)) !== ids.length) {
      throw new BadRequestException('recommendedIds: product not found');
    }
    return ids;
  }

  private async resolveChannels(
    ids: string[] | null | undefined,
  ): Promise<string[] | undefined> {
    if (!ids) return undefined;
    if ((await this.salesChannels.countByIds(ids)) !== ids.length) {
      throw new BadRequestException('channelIds: sales channel not found');
    }
    return ids;
  }

  private async resolveMedia(media: NonNullable<CreateProductDto['media']>) {
    const ids = media.map(m => m.mediaId);
    if ((await this.repository.countMedia(ids)) !== ids.length) {
      throw new BadRequestException('media: media not found');
    }
    return media.map(m => ({
      mediaId: m.mediaId,
      objectFit: m.objectFit ?? E_MediaFit.COVER,
    }));
  }

  /**
   * Request attributes → rows. Each must belong to the category, have the given level and carry
   * the field of its type; list values must exist.
   */
  private resolveAttributes(
    items: AttributeValueDto[],
    attributes: CategoryAttributes,
    level: E_AttributeLevel,
  ): AttributeValueData[] {
    return items.flatMap((item): AttributeValueData[] => {
      const attribute = attributes.find(a => a.key === item.key);
      const fail = (reason: string): never => {
        throw new BadRequestException(`attributes.${item.key}: ${reason}`);
      };
      if (!attributes.length || !attribute) {
        return fail('not an attribute of this category');
      }
      if (attribute.level !== level) {
        return fail(
          level === E_AttributeLevel.PRODUCT
            ? 'a variant attribute, set it on the variants'
            : 'a product attribute, set it on the product',
        );
      }
      switch (attribute.type) {
        case E_AttributeType.ENUM:
        case E_AttributeType.MULTI_ENUM: {
          const keys = item.valueKeys ?? [];
          if (keys.length === 0) return fail('valueKeys required');
          if (attribute.type === E_AttributeType.ENUM && keys.length > 1) {
            return fail('one value only');
          }
          return keys.map(key => {
            const value = attribute.values.find(v => v.valueKey === key);
            return value
              ? { attributeKey: attribute.key, valueId: value.id }
              : fail(`unknown value ${key}`);
          });
        }
        case E_AttributeType.NUMBER:
          return item.number === undefined
            ? fail('number required')
            : [{ attributeKey: attribute.key, numberValue: item.number }];
        case E_AttributeType.BOOLEAN:
          return item.flag === undefined
            ? fail('flag required')
            : [{ attributeKey: attribute.key, boolValue: item.flag }];
      }
    });
  }

  private async resolveVariants(
    items: VariantDto[],
    context: {
      attributes: CategoryAttributes;
      mediaIds: string[];
      stored: AdminProduct['variants'];
    },
  ): Promise<VariantData[]> {
    const { stored } = context;
    const fail = (index: number, reason: string): never => {
      throw new BadRequestException(`variants.${index}: ${reason}`);
    };

    const listedIds = new Set(items.flatMap(v => (v.id ? [v.id] : [])));
    if (listedIds.size !== items.filter(v => v.id).length) {
      throw new BadRequestException('variants: an id is listed twice');
    }
    const dropped = stored.filter(v => !listedIds.has(v.id));
    if (dropped.some(v => v.skuLockedAt)) {
      throw new ConflictException(
        'A variant sent to the CRM can not be deleted; switch it off instead',
      );
    }

    const resolved = items.map((item, index): VariantData => {
      const existing = item.id ? stored.find(v => v.id === item.id) : undefined;
      if (item.id && !existing) fail(index, 'not a variant of this product');
      if (item.compareAtPrice != null && item.compareAtPrice <= item.price) {
        fail(index, 'compareAtPrice must be above price');
      }
      if (item.mediaIds?.some(id => !context.mediaIds.includes(id))) {
        fail(index, 'mediaIds must be images of the product gallery');
      }

      let attributes =
        item.attributes &&
        this.resolveAttributes(
          item.attributes,
          context.attributes,
          E_AttributeLevel.VARIANT,
        );
      if (existing?.skuLockedAt) {
        // The CRM can't change them (commerce-integration.md §4)
        if (
          attributes &&
          signature(attributes) !==
            signature(this.toData(existing.attributeValues))
        ) {
          fail(index, 'the attributes are fixed once sent to the CRM');
        }
        attributes = undefined;
      }
      return {
        id: existing?.id,
        price: item.price,
        compareAtPrice: item.compareAtPrice ?? null,
        isActive: item.isActive ?? existing?.isActive ?? true,
        allowPreorder: item.allowPreorder ?? existing?.allowPreorder ?? false,
        preorderUntil:
          item.preorderUntil === undefined
            ? (existing?.preorderUntil ?? null)
            : item.preorderUntil
              ? new Date(`${item.preorderUntil}T00:00:00Z`)
              : null,
        // With a CRM the stock is its copy (commerce-integration.md §6): the CMS can't set it
        stock: this.provider
          ? (existing?.stock ?? 0)
          : (item.stock ?? existing?.stock ?? 0),
        weightGrams:
          item.weightGrams === undefined
            ? (existing?.weightGrams ?? null)
            : item.weightGrams,
        attributes,
        mediaIds: item.mediaIds ?? existing?.media.map(m => m.mediaId) ?? [],
      };
    });

    // Two variants with the same size and colour can't be told apart in the selector
    const signatures = resolved.map(
      (v, index) =>
        signature(
          v.attributes ??
            this.toData(stored.find(s => s.id === v.id)?.attributeValues ?? []),
        ) || `#${index}`,
    );
    const repeated = signatures.findIndex(
      (s, index) => signatures.indexOf(s) !== index,
    );
    if (resolved.length > 1 && repeated !== -1) {
      fail(repeated, 'another variant has the same attributes');
    }

    return resolved;
  }

  private toData(rows: StoredValue[]): AttributeValueData[] {
    return rows.map(row => ({
      attributeKey: row.attributeKey,
      valueId: row.valueId ?? undefined,
      numberValue: row.numberValue?.toNumber(),
      boolValue: row.boolValue ?? undefined,
    }));
  }

  private async getCategory(id: string) {
    const category = await this.repository.findCategory(id);
    if (!category)
      throw new BadRequestException('categoryId: category not found');
    return category;
  }

  private async getCollection(id: string) {
    const collection = await this.repository.findCollection(id);
    if (!collection)
      throw new BadRequestException('collectionId: collection not found');
    return collection;
  }

  private async assertUniqueSlug(slug: string, exceptId?: string) {
    if (await this.repository.slugTaken(slug, exceptId)) {
      throw new ConflictException('slug is already taken');
    }
  }

  private async getOrThrow(id: string): Promise<AdminProduct> {
    const product = await this.repository.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // The storefront reads products from the API in step 3; the tags are ready for it
  private notifyStorefront(...slugs: string[]) {
    this.revalidation.notify([
      storefrontTags.products,
      ...new Set(slugs.map(slug => storefrontTags.product(slug))),
    ]);
  }

  //COMMENT the checks above lost a race with another request, or a counter is exhausted
  private rethrow(error: unknown): never {
    if (error instanceof ProductNotPublishableError) {
      throw new BadRequestException(error.message);
    }
    if (isPrismaError(error, 'P2002')) {
      throw new ConflictException('slug or SKU is already taken');
    }
    if (isPrismaError(error, 'P2003')) {
      throw new BadRequestException(
        'A referenced media, category or collection is gone',
      );
    }
    if (isPrismaError(error, 'P2025')) {
      throw new NotFoundException('Product not found');
    }
    const message = error instanceof Error ? error.message : '';
    if (message.includes('collections_product_sku_counter_check')) {
      throw new ConflictException(
        'The collection has no free product number (999 used)',
      );
    }
    if (message.includes('products_variant_sku_counter_check')) {
      throw new ConflictException(
        'The product has no free variant number (99 used)',
      );
    }
    throw error;
  }

  private toCategoryRef(category: AdminProduct['category']) {
    return {
      id: category.id,
      slug: category.slug,
      title: category.translations[0]?.title ?? null,
      skuCode: category.skuCode,
    };
  }

  private toCollectionRef(collection: AdminProduct['collection']) {
    return {
      id: collection.id,
      slug: collection.slug,
      title: collection.translations[0]?.title ?? null,
      skuPrefix: collection.skuPrefix,
    };
  }

  private toVariantResponse(
    variant: AdminProduct['variants'][number],
  ): AdminVariantResponse {
    return {
      id: variant.id,
      sku: variant.sku,
      skuLocked: !!variant.skuLockedAt,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      sortOrder: variant.sortOrder,
      isActive: variant.isActive,
      allowPreorder: variant.allowPreorder,
      preorderUntil: variant.preorderUntil?.toISOString().slice(0, 10) ?? null,
      stock: variant.stock,
      crmReserved: variant.crmReserved,
      reserved: variant.reserved,
      weightGrams: variant.weightGrams,
      attributes: toAttributeResponses(variant.attributeValues),
      mediaIds: variant.media.map(m => m.mediaId),
    };
  }

  private async respond(product: AdminProduct): Promise<AdminProductResponse> {
    return this.toResponse(product, await this.crmState(product.id));
  }

  private async crmState(id: string): Promise<ProductCrmResponse> {
    if (!this.provider) {
      return { state: 'off', error: null, syncedAt: null, externalId: null };
    }
    const [job, ref] = await Promise.all([
      this.crm.findJob(this.provider.name, id),
      this.crm.findProductRef(this.provider.name, id),
    ]);
    const state = !job
      ? 'none'
      : job.status === 'DONE'
        ? 'synced'
        : job.status === 'FAILED'
          ? 'failed'
          : job.status === 'GONE'
            ? 'gone'
            : 'pending';
    return {
      state,
      error: job?.lastError ?? null,
      syncedAt: job?.doneAt ?? null,
      externalId: ref?.externalId ?? null,
    };
  }

  private toResponse(
    product: AdminProduct,
    crm: ProductCrmResponse,
  ): AdminProductResponse {
    return {
      id: product.id,
      slug: product.slug,
      status: product.status,
      showOnSite: isOnSite(product.salesChannels),
      channels: product.salesChannels.map(c => c.channel),
      category: this.toCategoryRef(product.category),
      collection: this.toCollectionRef(product.collection),
      skuSequence: product.skuSequence,
      badges: product.badges,
      newUntil: product.newUntil,
      publishedAt: product.publishedAt,
      translations: product.translations.map(t => ({
        languageCode: t.languageCode,
        title: t.title,
        description: t.description,
        // Written only through the DTO shape
        characteristics: t.characteristics as ProductCharacteristic[],
        care: t.care,
        metaTitle: t.metaTitle,
        metaDescription: t.metaDescription,
      })),
      media: product.media.map(m => ({
        media: this.mediaService.toResponse(m.media),
        objectFit: m.objectFit,
      })),
      attributes: toAttributeResponses(product.attributeValues),
      variants: product.variants.map(v => this.toVariantResponse(v)),
      recommendedIds: product.recommendations.map(r => r.recommendedId),
      crm,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}

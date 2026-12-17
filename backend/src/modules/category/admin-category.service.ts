import { isPrismaError } from '@common/utils';
import {
  COMMERCE_PROVIDER_TOKEN,
  CommerceProviderError,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import { MediaService } from '@modules/media/media.service';
import { E_Locale } from '@prisma/client';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  type AdminCategory,
  CategoryRepository,
  type CategoryTranslationData,
} from './category.repository';
import {
  AdminCategoryResponse,
  CategoryImportResponse,
  ExternalCategoryListResponse,
} from './category.responses';
import {
  CategoryOrderDto,
  CategoryTranslationDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto/category.dto';

export interface ICategoryActor {
  actorId: string;
  ip: string;
}

type CategoryCoreDto = Omit<UpdateCategoryDto, 'translations'>;

// Columns without NULL in the database; PATCH may omit them but not clear them
const NOT_NULLABLE = [
  'slug',
  'isActive',
  'skuCode',
] as const satisfies (keyof CategoryCoreDto)[];

// A translation replaces the row as a whole, so omitted optional fields are cleared
// Names compared the way people read them: case and repeated spaces ignored
const sameName = (a: string, b: string) =>
  a.trim().replace(/\s+/g, ' ').toLowerCase() ===
  b.trim().replace(/\s+/g, ' ').toLowerCase();

const toTranslationData = (
  t: CategoryTranslationDto,
): CategoryTranslationData => ({
  imageAlt: null,
  metaTitle: null,
  metaDescription: null,
  ...t,
  care: t.care?.trim() || null,
});

@Injectable()
export class AdminCategoryService {
  private readonly logger = new Logger(AdminCategoryService.name);

  constructor(
    private readonly repository: CategoryRepository,
    private readonly mediaService: MediaService,
    private readonly revalidation: RevalidationService,
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly commerce: ICommerceProvider | null,
  ) {}

  async findAll(): Promise<AdminCategoryResponse[]> {
    return (await this.repository.findAll()).map(category =>
      this.toResponse(category),
    );
  }

  async findOne(id: string): Promise<AdminCategoryResponse> {
    return this.toResponse(await this.getOrThrow(id));
  }

  async create(
    { translations, ...core }: CreateCategoryDto,
    { actorId, ip }: ICategoryActor,
  ): Promise<AdminCategoryResponse> {
    await this.assertReferences(core);
    await this.assertUniqueSlug(core.slug);
    if (core.skuCode) {
      await this.assertUniqueSkuCode(core.skuCode);
    }

    const id = await this.repository
      .create(core, translations.map(toTranslationData), {
        actorId,
        ip,
        action: 'category.create',
        meta: { slug: core.slug },
      })
      .catch(error => this.rethrow(error));
    this.notifyStorefront();
    await this.autoPushToCrm(id, { actorId, ip });
    return this.findOne(id);
  }

  async update(
    id: string,
    { translations, ...core }: UpdateCategoryDto,
    { actorId, ip }: ICategoryActor,
  ): Promise<AdminCategoryResponse> {
    const current = await this.getOrThrow(id);
    for (const key of NOT_NULLABLE) {
      if (core[key] === null) {
        throw new BadRequestException(`${key} can not be null`);
      }
    }
    await this.assertReferences(core, id);
    if (core.slug) {
      await this.assertUniqueSlug(core.slug, id);
    }
    if (core.skuCode !== undefined && core.skuCode !== current.skuCode) {
      // Printed labels and the CRM already carry the old code
      if (current._count.products > 0) {
        throw new ConflictException(
          'skuCode is fixed once the category has products',
        );
      }
      if (core.skuCode) {
        await this.assertUniqueSkuCode(core.skuCode, id);
      }
    }

    await this.repository
      .update(
        id,
        // NOT_NULLABLE fields are checked above
        core as Parameters<CategoryRepository['update']>[1],
        (translations ?? []).map(toTranslationData),
        {
          actorId,
          ip,
          action: 'category.update',
          targetId: id,
          meta: {
            fields: Object.keys(core),
            languages: (translations ?? []).map(t => t.languageCode),
          },
        },
      )
      .catch(error => this.rethrow(error));
    this.notifyStorefront();
    await this.autoPushToCrm(id, { actorId, ip });
    return this.findOne(id);
  }

  /**
   * Puts the category into the CRM (the CMS is the source, the CRM follows). An already linked
   * category is left as it is. Otherwise a free CRM category with the same uk title is linked (no
   * duplicate, like products matched by SKU), else a new one is created. Without a provider: 503;
   * a CRM failure: 502 and nothing is changed.
   */
  async pushToCrm(
    id: string,
    actor: ICategoryActor,
  ): Promise<AdminCategoryResponse> {
    if (!this.commerce) {
      throw new ServiceUnavailableException(
        'No commerce provider is configured',
      );
    }
    const category = await this.getOrThrow(id);
    if (!category.externalCategory) {
      await this.linkInCrm(category, this.commerce, actor).catch(
        (error: unknown) => {
          if (error instanceof CommerceProviderError) {
            throw new BadGatewayException(error.message);
          }
          throw error;
        },
      );
    }
    return this.findOne(id);
  }

  //COMMENT the whole list in its new order: a stale list is refused instead of leaving gaps
  async setOrder(
    { ids }: CategoryOrderDto,
    { actorId, ip }: ICategoryActor,
  ): Promise<void> {
    const total = await this.repository.countAll();
    if (
      ids.length !== total ||
      (await this.repository.countByIds(ids)) !== total
    ) {
      throw new BadRequestException(
        'ids must list every category exactly once',
      );
    }
    await this.repository.setOrder(ids, {
      actorId,
      ip,
      action: 'category.reorder',
      meta: { ids },
    });
    this.notifyStorefront();
  }

  //COMMENT translations go by cascade; the image stays in the media library, the CRM row in the mirror
  async remove(id: string, { actorId, ip }: ICategoryActor): Promise<void> {
    const { slug, _count } = await this.getOrThrow(id);
    if (_count.products > 0) {
      throw new ConflictException('The category has products');
    }
    await this.repository
      .delete(id, {
        actorId,
        ip,
        action: 'category.delete',
        targetId: id,
        meta: { slug },
      })
      .catch(error => this.rethrow(error));
    this.notifyStorefront();
  }

  async findExternal(): Promise<ExternalCategoryListResponse> {
    if (!this.commerce) {
      return { provider: null, items: [] };
    }
    const rows = await this.repository.findExternalAll(this.commerce.name);
    return {
      provider: this.commerce.name,
      items: rows.map(row => ({
        id: row.id,
        provider: row.provider,
        externalId: row.externalId,
        name: row.name,
        missingAt: row.missingAt,
        lastSeenAt: row.lastSeenAt,
        category: row.category && {
          id: row.category.id,
          slug: row.category.slug,
          title: row.category.translations[0]?.title ?? null,
        },
      })),
    };
  }

  /**
   * Reads the CRM's whole category list and writes it into the mirror. Without a configured
   * provider: 503; when the CRM fails: 502 and nothing is changed (no false "missing").
   */
  async importExternal({
    actorId,
    ip,
  }: ICategoryActor): Promise<CategoryImportResponse> {
    if (!this.commerce) {
      throw new ServiceUnavailableException(
        'No commerce provider is configured',
      );
    }
    const categories = await this.commerce
      .listCategories()
      .catch((error: unknown) => {
        if (error instanceof CommerceProviderError) {
          throw new BadGatewayException(error.message);
        }
        throw error;
      });
    const summary = await this.repository.importExternal(
      this.commerce.name,
      categories,
      {
        actorId,
        ip,
        action: 'category.import',
      },
    );
    return { provider: this.commerce.name, ...summary };
  }

  //COMMENT after a save: active categories without a link go to the CRM; a failure doesn't undo
  //COMMENT the save, the editor then offers "Send to the CRM" (pushToCrm)
  private async autoPushToCrm(id: string, actor: ICategoryActor) {
    if (!this.commerce) return;
    const category = await this.getOrThrow(id);
    if (!category.isActive || category.externalCategory) return;
    await this.linkInCrm(category, this.commerce, actor).catch(
      (error: unknown) => {
        this.logger.warn(
          `Category ${category.slug} not sent to the CRM: ${String(error)}`,
        );
      },
    );
  }

  /**
   * The product push (commerce-integration.md §8): an active category without a link goes to the
   * CRM first, so the card gets its category. No actor (the CRM queue); throws on a CRM failure.
   */
  async ensureCrmLink(id: string): Promise<void> {
    if (!this.commerce) return;
    const category = await this.getOrThrow(id);
    if (!category.isActive || category.externalCategory) return;
    await this.linkInCrm(category, this.commerce, {});
  }

  private async linkInCrm(
    category: AdminCategory,
    commerce: ICommerceProvider,
    { actorId, ip }: Partial<ICategoryActor>,
  ) {
    const title = category.translations.find(
      t => t.languageCode === E_Locale.uk,
    )?.title;
    if (!title) {
      throw new BadRequestException('The category has no Ukrainian title');
    }
    // The whole CRM list, so a category made by hand in the CRM is found, not duplicated
    const crmCategories = await commerce.listCategories();
    const linked = await this.repository.findLinkedExternalIds(
      commerce.name,
      crmCategories.map(c => c.externalId),
    );
    const existing = crmCategories.find(
      c => !linked.has(c.externalId) && sameName(c.name, title),
    );
    const external = existing ?? (await commerce.createCategory(title));
    await this.repository
      .linkExternal(category.id, commerce.name, external, {
        actorId,
        ip,
        action: existing ? 'category.crm_link' : 'category.crm_create',
        targetId: category.id,
        meta: { provider: commerce.name, externalId: external.externalId },
      })
      .catch(error => this.rethrow(error));
  }

  // Changes the storefront category list (the storefront reads it in the next step)
  private notifyStorefront() {
    // Products of a hidden category leave the storefront too
    this.revalidation.notify([
      storefrontTags.categories,
      storefrontTags.products,
    ]);
  }

  private async getOrThrow(id: string): Promise<AdminCategory> {
    const category = await this.repository.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  // Unknown media or CRM category is a client error (400); a CRM category of another site category is 409
  private async assertReferences(
    { imageId, externalCategoryId }: CategoryCoreDto,
    exceptId?: string,
  ) {
    if (imageId && !(await this.repository.mediaExists(imageId))) {
      throw new BadRequestException('imageId: media not found');
    }
    if (externalCategoryId) {
      const external = await this.repository.findExternal(externalCategoryId);
      if (!external) {
        throw new BadRequestException(
          'externalCategoryId: CRM category not found',
        );
      }
      if (external.category && external.category.id !== exceptId) {
        throw new ConflictException(
          'This CRM category is linked to another category',
        );
      }
    }
  }

  private async assertUniqueSkuCode(skuCode: string, exceptId?: string) {
    if (await this.repository.skuCodeTaken(skuCode, exceptId)) {
      throw new ConflictException('skuCode is already taken');
    }
  }

  private async assertUniqueSlug(slug: string, exceptId?: string) {
    if (await this.repository.slugTaken(slug, exceptId)) {
      throw new ConflictException('slug is already taken');
    }
  }

  //COMMENT the same checks lost a race with another request
  private rethrow(error: unknown): never {
    if (isPrismaError(error, 'P2002')) {
      throw new ConflictException(
        'slug, SKU code or CRM category is already taken',
      );
    }
    //COMMENT the SKU code sequence stops at 99 (two digits)
    if (
      error instanceof Error &&
      error.message.includes('category_sku_code_seq')
    ) {
      throw new ConflictException(
        'No free category SKU code: 01-99 are all used',
      );
    }
    if (isPrismaError(error, 'P2003')) {
      throw new BadRequestException(
        'A referenced media or CRM category is gone',
      );
    }
    if (isPrismaError(error, 'P2025')) {
      throw new NotFoundException('Category not found');
    }
    throw error;
  }

  private toResponse(category: AdminCategory): AdminCategoryResponse {
    const { externalCategory: external } = category;
    return {
      id: category.id,
      slug: category.slug,
      sortOrder: category.sortOrder,
      isActive: category.isActive,
      skuCode: category.skuCode,
      productCount: category._count.products,
      image: category.image && this.mediaService.toResponse(category.image),
      external: external && {
        id: external.id,
        provider: external.provider,
        externalId: external.externalId,
        name: external.name,
        missingAt: external.missingAt,
      },
      translations: category.translations.map(t => ({
        languageCode: t.languageCode,
        title: t.title,
        description: t.description,
        imageAlt: t.imageAlt,
        care: t.care,
        metaTitle: t.metaTitle,
        metaDescription: t.metaDescription,
      })),
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}

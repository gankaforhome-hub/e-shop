import { isPrismaError } from '@common/utils';
import {
  COMMERCE_PROVIDER_TOKEN,
  CommerceProviderError,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import { MediaService } from '@modules/media/media.service';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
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
] as const satisfies (keyof CategoryCoreDto)[];

// A translation replaces the row as a whole, so omitted optional fields are cleared
const toTranslationData = (
  t: CategoryTranslationDto,
): CategoryTranslationData => ({
  imageAlt: null,
  metaTitle: null,
  metaDescription: null,
  ...t,
});

@Injectable()
export class AdminCategoryService {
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

    const id = await this.repository
      .create(core, translations.map(toTranslationData), {
        actorId,
        ip,
        action: 'category.create',
        meta: { slug: core.slug },
      })
      .catch(error => this.rethrow(error));
    this.notifyStorefront();
    return this.findOne(id);
  }

  async update(
    id: string,
    { translations, ...core }: UpdateCategoryDto,
    { actorId, ip }: ICategoryActor,
  ): Promise<AdminCategoryResponse> {
    await this.getOrThrow(id);
    for (const key of NOT_NULLABLE) {
      if (core[key] === null) {
        throw new BadRequestException(`${key} can not be null`);
      }
    }
    await this.assertReferences(core, id);
    if (core.slug) {
      await this.assertUniqueSlug(core.slug, id);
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
    const { slug } = await this.getOrThrow(id);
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

  // Changes the storefront category list (the storefront reads it in the next step)
  private notifyStorefront() {
    this.revalidation.notify([storefrontTags.categories]);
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

  private async assertUniqueSlug(slug: string, exceptId?: string) {
    if (await this.repository.slugTaken(slug, exceptId)) {
      throw new ConflictException('slug is already taken');
    }
  }

  //COMMENT the same checks lost a race with another request
  private rethrow(error: unknown): never {
    if (isPrismaError(error, 'P2002')) {
      throw new ConflictException('slug or CRM category is already taken');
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
        metaTitle: t.metaTitle,
        metaDescription: t.metaDescription,
      })),
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}

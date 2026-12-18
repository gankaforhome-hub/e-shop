import { isPrismaError } from '@common/utils';
import { MediaService } from '@modules/media/media.service';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { E_Locale } from '@prisma/client';
import { type IHomeActor } from './admin-home.service';
import { HomeNewCollectionDto } from './dto/home-new-collection.dto';
import {
  HomeNewCollectionData,
  HomeNewCollectionRow,
  HomeNewCollectionText,
  HomeRepository,
} from './home.repository';
import {
  AdminHomeNewCollectionResponse,
  HomeNewCollectionResponse,
} from './responses/home-new-collection.response';

const FALLBACK_LOCALE = E_Locale.uk;

const NOT_SHOWABLE =
  'A shown entry needs a collection, both photos and a subtitle in every language';

// A calendar day both ways: stored as DATE (UTC midnight in Prisma)
const toDay = (date: Date | null) =>
  date ? date.toISOString().slice(0, 10) : null;

const isComplete = (
  data: Pick<
    HomeNewCollectionData,
    'collectionId' | 'leftImageId' | 'rightImageId'
  >,
  texts: Pick<HomeNewCollectionText, 'languageCode' | 'subtitle'>[],
) =>
  Boolean(data.collectionId && data.leftImageId && data.rightImageId) &&
  Object.values(E_Locale).every(
    locale => texts.find(t => t.languageCode === locale)?.subtitle,
  );

/**
 * Entries of the home "New collection" block (below "Recommended"): drafts made in the CMS, at
 * most one shown. The storefront shows it while its collection is visible; otherwise it keeps
 * its static block.
 */
@Injectable()
export class HomeNewCollectionService {
  constructor(
    private readonly repository: HomeRepository,
    private readonly mediaService: MediaService,
    private readonly revalidation: RevalidationService,
  ) {}

  async findAll(): Promise<AdminHomeNewCollectionResponse[]> {
    return (await this.repository.findNewCollections()).map(row =>
      this.toResponse(row),
    );
  }

  async findOne(id: string): Promise<AdminHomeNewCollectionResponse> {
    return this.toResponse(await this.getOrThrow(id));
  }

  async create(
    dto: HomeNewCollectionDto,
    actor: IHomeActor,
  ): Promise<AdminHomeNewCollectionResponse> {
    return this.save(undefined, dto, actor);
  }

  async update(
    id: string,
    dto: HomeNewCollectionDto,
    actor: IHomeActor,
  ): Promise<AdminHomeNewCollectionResponse> {
    await this.getOrThrow(id);
    return this.save(id, dto, actor);
  }

  /** Puts one entry on the storefront (null: none, the static block). */
  async setShown(id: string | null, { actorId, ip }: IHomeActor) {
    if (id) {
      const row = await this.getOrThrow(id);
      if (!isComplete(row, row.translations)) {
        throw new BadRequestException(NOT_SHOWABLE);
      }
    }
    await this.repository.setShownNewCollection(id, {
      actorId,
      ip,
      action: 'home.new_collection.show',
      targetId: id ?? undefined,
    });
    this.notifyStorefront();
  }

  //COMMENT the photos stay in the media library
  async remove(id: string, { actorId, ip }: IHomeActor): Promise<void> {
    await this.getOrThrow(id);
    await this.repository
      .deleteNewCollection(id, {
        actorId,
        ip,
        action: 'home.new_collection.delete',
        targetId: id,
      })
      .catch((error: unknown) => {
        if (isPrismaError(error, 'P2025')) {
          throw new NotFoundException('Entry not found');
        }
        throw error;
      });
    this.notifyStorefront();
  }

  /** The shown entry as the storefront shows it; 404 when the storefront keeps its static block. */
  async findPublic(lang: E_Locale): Promise<HomeNewCollectionResponse> {
    const row = await this.repository.findActiveNewCollection();
    const collection = row?.collection;
    const leftImage = row?.leftImage;
    const rightImage = row?.rightImage;
    // A hidden collection would make the button a 404
    if (!row || !collection?.isActive || !leftImage || !rightImage) {
      throw new NotFoundException('The block is not shown');
    }

    const text = (field: 'subtitle' | 'teaser') =>
      row.translations.find(t => t.languageCode === lang)?.[field] ||
      row.translations.find(t => t.languageCode === FALLBACK_LOCALE)?.[field] ||
      null;
    const title =
      collection.translations.find(t => t.languageCode === lang)?.title ||
      collection.translations.find(t => t.languageCode === FALLBACK_LOCALE)
        ?.title ||
      collection.slug;
    const subtitle = text('subtitle');
    if (!subtitle) throw new NotFoundException('The block is not shown');

    return {
      subtitle,
      teaser: text('teaser'),
      collection: { slug: collection.slug, title },
      releaseDate: toDay(row.releaseDate),
      leftImage: this.mediaService.toPublicResponse(leftImage, title),
      rightImage: this.mediaService.toPublicResponse(rightImage, title),
    };
  }

  private async save(
    id: string | undefined,
    { translations = [], ...dto }: HomeNewCollectionDto,
    { actorId, ip }: IHomeActor,
  ): Promise<AdminHomeNewCollectionResponse> {
    const texts: HomeNewCollectionText[] = translations.map(
      ({ languageCode, subtitle, teaser }) => ({
        languageCode,
        subtitle: subtitle?.trim() || null,
        teaser: teaser?.trim() || null,
      }),
    );
    const data: HomeNewCollectionData = {
      collectionId: dto.collectionId ?? null,
      leftImageId: dto.leftImageId ?? null,
      rightImageId: dto.rightImageId ?? null,
      releaseDate: dto.releaseDate
        ? new Date(`${dto.releaseDate}T00:00:00Z`)
        : null,
      isActive: dto.isActive,
    };

    if (data.isActive && !isComplete(data, texts)) {
      throw new BadRequestException(NOT_SHOWABLE);
    }
    if (
      data.collectionId &&
      !(await this.repository.collectionExists(data.collectionId))
    ) {
      throw new BadRequestException('collectionId: collection not found');
    }
    const mediaIds = [
      ...new Set(
        [data.leftImageId, data.rightImageId].filter(value => value !== null),
      ),
    ];
    if ((await this.repository.countMedia(mediaIds)) !== mediaIds.length) {
      throw new BadRequestException('A photo: media not found');
    }

    const savedId = await this.repository
      .saveNewCollection(id, data, texts, {
        actorId,
        ip,
        action: id
          ? 'home.new_collection.update'
          : 'home.new_collection.create',
        meta: { isActive: data.isActive, collectionId: data.collectionId },
      })
      .catch((error: unknown) => {
        //COMMENT the same checks lost a race with another request
        if (isPrismaError(error, 'P2003')) {
          throw new BadRequestException(
            'A referenced media or collection is gone',
          );
        }
        if (isPrismaError(error, 'P2025')) {
          throw new NotFoundException('Entry not found');
        }
        throw error;
      });
    this.notifyStorefront();
    return this.findOne(savedId);
  }

  //COMMENT the storefront caches the block under the collections tag, which collection and
  //media changes revalidate too
  private notifyStorefront() {
    this.revalidation.notify([storefrontTags.collections]);
  }

  private async getOrThrow(id: string): Promise<HomeNewCollectionRow> {
    const row = await this.repository.findNewCollection(id);
    if (!row) throw new NotFoundException('Entry not found');
    return row;
  }

  private toResponse(
    row: HomeNewCollectionRow,
  ): AdminHomeNewCollectionResponse {
    return {
      id: row.id,
      collection: row.collection,
      leftImage: row.leftImage
        ? this.mediaService.toResponse(row.leftImage)
        : null,
      rightImage: row.rightImage
        ? this.mediaService.toResponse(row.rightImage)
        : null,
      releaseDate: toDay(row.releaseDate),
      isActive: row.isActive,
      live:
        row.isActive &&
        row.collection?.isActive === true &&
        row.leftImageId !== null &&
        row.rightImageId !== null,
      translations: row.translations.map(
        ({ languageCode, subtitle, teaser }) => ({
          languageCode,
          subtitle,
          teaser,
        }),
      ),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}

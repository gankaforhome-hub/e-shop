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
import { HomeNewCollectionDto } from './dto/home-new-collection.dto';
import { type IHomeActor } from './admin-home.service';
import {
  HomeNewCollectionRow,
  HomeNewCollectionText,
  HomeRepository,
} from './home.repository';
import {
  AdminHomeNewCollectionResponse,
  HomeNewCollectionResponse,
} from './responses/home-new-collection.response';

const FALLBACK_LOCALE = E_Locale.uk;

// A calendar day both ways: stored as DATE (UTC midnight in Prisma)
const toDay = (date: Date | null) =>
  date ? date.toISOString().slice(0, 10) : null;

/**
 * The home "New collection" block (below "Recommended"). The storefront shows it only when
 * it is switched on and its collection is visible; otherwise it keeps its static block.
 */
@Injectable()
export class HomeNewCollectionService {
  constructor(
    private readonly repository: HomeRepository,
    private readonly mediaService: MediaService,
    private readonly revalidation: RevalidationService,
  ) {}

  async findAdmin(): Promise<AdminHomeNewCollectionResponse> {
    const row = await this.repository.findNewCollection();
    return {
      collection: row?.collection ?? null,
      leftImage: row?.leftImage
        ? this.mediaService.toResponse(row.leftImage)
        : null,
      rightImage: row?.rightImage
        ? this.mediaService.toResponse(row.rightImage)
        : null,
      releaseDate: toDay(row?.releaseDate ?? null),
      isActive: row?.isActive ?? false,
      live: row ? this.isLive(row) : false,
      translations: (row?.translations ?? []).map(
        ({ languageCode, subtitle, teaser }) => ({
          languageCode,
          subtitle,
          teaser,
        }),
      ),
      updatedAt: row?.updatedAt ?? null,
    };
  }

  async save(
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
    const data = {
      collectionId: dto.collectionId ?? null,
      leftImageId: dto.leftImageId ?? null,
      rightImageId: dto.rightImageId ?? null,
      releaseDate: dto.releaseDate
        ? new Date(`${dto.releaseDate}T00:00:00Z`)
        : null,
      isActive: dto.isActive,
    };

    if (
      data.isActive &&
      (!data.collectionId ||
        !data.leftImageId ||
        !data.rightImageId ||
        Object.values(E_Locale).some(
          locale => !texts.find(t => t.languageCode === locale)?.subtitle,
        ))
    ) {
      throw new BadRequestException(
        'A shown block needs a collection, both photos and a subtitle in every language',
      );
    }
    if (
      data.collectionId &&
      !(await this.repository.collectionExists(data.collectionId))
    ) {
      throw new BadRequestException('collectionId: collection not found');
    }
    const mediaIds = [
      ...new Set(
        [data.leftImageId, data.rightImageId].filter(id => id !== null),
      ),
    ];
    if ((await this.repository.countMedia(mediaIds)) !== mediaIds.length) {
      throw new BadRequestException('A photo: media not found');
    }

    await this.repository
      .saveNewCollection(data, texts, {
        actorId,
        ip,
        action: 'home.new_collection',
        meta: { isActive: data.isActive, collectionId: data.collectionId },
      })
      .catch((error: unknown) => {
        //COMMENT the same checks lost a race with another request
        if (isPrismaError(error, 'P2003')) {
          throw new BadRequestException(
            'A referenced media or collection is gone',
          );
        }
        throw error;
      });
    //COMMENT the storefront caches the block under the collections tag, which collection and
    //media changes revalidate too
    this.revalidation.notify([storefrontTags.collections]);
    return this.findAdmin();
  }

  /** The block as the storefront shows it; 404 when the storefront keeps its static one. */
  async findPublic(lang: E_Locale): Promise<HomeNewCollectionResponse> {
    const row = await this.repository.findNewCollection();
    if (!row || !this.isLive(row)) {
      throw new NotFoundException('The block is not shown');
    }
    const { collection, leftImage, rightImage } = row;
    if (!collection || !leftImage || !rightImage) {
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

  //COMMENT a hidden collection would make the button a 404
  private isLive(row: HomeNewCollectionRow): boolean {
    return (
      row.isActive &&
      row.collection?.isActive === true &&
      row.leftImageId !== null &&
      row.rightImageId !== null
    );
  }
}

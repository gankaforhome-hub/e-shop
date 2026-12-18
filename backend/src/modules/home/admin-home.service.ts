import { MediaService } from '@modules/media/media.service';
import { getAvailability } from '@modules/product/lib/availability';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { E_ProductBadge, E_ProductStatus } from '@prisma/client';
import { HomeFeaturedDto } from './dto/home-featured.dto';
import { type HomeCandidate, HomeRepository } from './home.repository';
import {
  HomeFeaturedProductResponse,
  HomeFeaturedResponse,
} from './responses/home-featured.response';

export interface IHomeActor {
  actorId: string;
  ip: string;
}

/** The home "Recommended" block: its own list from the CMS; without one the storefront shows new products. */
@Injectable()
export class AdminHomeService {
  constructor(
    private readonly repository: HomeRepository,
    private readonly mediaService: MediaService,
    private readonly revalidation: RevalidationService,
  ) {}

  async findFeatured(): Promise<HomeFeaturedResponse> {
    const rows = await this.repository.findCandidates();
    const now = Date.now();
    return {
      productIds: rows
        .filter(row => row.homeFeatured)
        .toSorted(
          (a, b) =>
            (a.homeFeatured?.sortOrder ?? 0) - (b.homeFeatured?.sortOrder ?? 0),
        )
        .map(row => row.id),
      products: rows.map(row => this.toProduct(row, now)),
    };
  }

  async setFeatured(
    { productIds }: HomeFeaturedDto,
    { actorId, ip }: IHomeActor,
  ): Promise<void> {
    if (
      (await this.repository.countProducts(productIds)) !== productIds.length
    ) {
      throw new BadRequestException('productIds: product not found');
    }
    await this.repository.setFeatured(productIds, {
      actorId,
      ip,
      action: 'home.featured',
      meta: { productIds },
    });
    // The pins ride on GET /products
    this.revalidation.notify([storefrontTags.products]);
  }

  //COMMENT the same rules as ProductRepository.findPublished and the public NEW badge
  private toProduct(
    row: HomeCandidate,
    now: number,
  ): HomeFeaturedProductResponse {
    return {
      id: row.id,
      title: row.translations[0]?.title ?? null,
      sku: row.variants[0]?.sku ?? null,
      image: row.media[0]
        ? this.mediaService.toResponse(row.media[0].media)
        : null,
      visible:
        row.status === E_ProductStatus.PUBLISHED &&
        row.salesChannels.length > 0 &&
        row.category.isActive &&
        row.collection.isActive &&
        row.variants.some(v => v.isActive),
      isNew:
        row.badges.includes(E_ProductBadge.NEW) &&
        (!row.newUntil || row.newUntil.getTime() > now),
      availability: getAvailability(row.variants),
      publishedAt: row.publishedAt,
    };
  }
}

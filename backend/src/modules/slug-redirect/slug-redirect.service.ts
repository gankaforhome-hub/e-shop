import { PrismaService } from '@database/prisma/prisma.service';
import { ON_SITE } from '@modules/product/lib/sales-channels';
import { Injectable, NotFoundException } from '@nestjs/common';
import { E_Locale, E_ProductStatus } from '@prisma/client';
import { SlugRedirectResponse } from './slug-redirect.dto';
import { type SlugEntityType } from './slug-redirect.writes';

@Injectable()
export class SlugRedirectService {
  constructor(private readonly db: PrismaService) {}

  //COMMENT the current slug of the entity an old slug led to; hidden entities are not revealed
  async resolve(
    entityType: SlugEntityType,
    oldSlug: string,
    languageCode: E_Locale,
  ): Promise<SlugRedirectResponse> {
    const redirect = await this.db.slugRedirect.findUnique({
      where: {
        entityType_languageCode_oldSlug: { entityType, languageCode, oldSlug },
      },
      select: { entityId: true },
    });
    if (!redirect) {
      throw new NotFoundException('No redirect for this slug');
    }
    const target = await this.findVisible(entityType, redirect.entityId);
    if (!target) {
      throw new NotFoundException('No redirect for this slug');
    }
    return { slug: target.slug };
  }

  private findVisible(entityType: SlugEntityType, id: string) {
    const select = { slug: true };
    switch (entityType) {
      case 'collection':
        return this.db.collection.findFirst({
          where: { id, isActive: true },
          select,
        });
      case 'category':
        return this.db.category.findFirst({
          where: { id, isActive: true },
          select,
        });
      case 'product':
        return this.db.product.findFirst({
          where: { id, status: E_ProductStatus.PUBLISHED, ...ON_SITE },
          select,
        });
    }
  }
}

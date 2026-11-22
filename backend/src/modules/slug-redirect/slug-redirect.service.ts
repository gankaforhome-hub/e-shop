import { PrismaService } from '@database/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { E_Locale } from '@prisma/client';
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
    const where = { id: redirect.entityId, isActive: true };
    const target =
      entityType === 'collection'
        ? await this.db.collection.findFirst({ where, select: { slug: true } })
        : await this.db.category.findFirst({ where, select: { slug: true } });
    if (!target) {
      throw new NotFoundException('No redirect for this slug');
    }
    return { slug: target.slug };
  }
}

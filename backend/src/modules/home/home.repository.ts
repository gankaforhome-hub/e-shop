import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
import { E_Locale, E_ProductStatus, Prisma } from '@prisma/client';

const CANDIDATE_INCLUDE = {
  translations: {
    where: { languageCode: E_Locale.uk },
    select: { title: true },
  },
  media: { orderBy: { sortOrder: 'asc' }, take: 1, include: { media: true } },
  variants: {
    orderBy: { sortOrder: 'asc' },
    select: {
      sku: true,
      isActive: true,
      stock: true,
      crmReserved: true,
      reserved: true,
      allowPreorder: true,
    },
  },
  category: { select: { isActive: true } },
  collection: { select: { isActive: true } },
  homeFeatured: { select: { sortOrder: true } },
} satisfies Prisma.ProductInclude;

export type HomeCandidate = Prisma.ProductGetPayload<{
  include: typeof CANDIDATE_INCLUDE;
}>;

@Injectable()
export class HomeRepository {
  constructor(private readonly db: PrismaService) {}

  //COMMENT every product that is not archived, plus pinned archived ones (so the editor can unpin them)
  findCandidates(): Promise<HomeCandidate[]> {
    return this.db.product.findMany({
      where: {
        OR: [
          { status: { not: E_ProductStatus.ARCHIVED } },
          { homeFeatured: { isNot: null } },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
      include: CANDIDATE_INCLUDE,
    });
  }

  countProducts(ids: string[]): Promise<number> {
    return this.db.product.count({ where: { id: { in: ids } } });
  }

  async setFeatured(productIds: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      this.db.homeFeaturedProduct.deleteMany(),
      this.db.homeFeaturedProduct.createMany({
        data: productIds.map((productId, index) => ({
          productId,
          sortOrder: index,
        })),
      }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }
}

import { PrismaService } from '@database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CustomerFavorite } from '@prisma/client';

@Injectable()
export class FavoriteRepository {
  constructor(private readonly db: PrismaService) {}

  //COMMENT newest first, as the storefront lists them
  findAll(customerId: string): Promise<CustomerFavorite[]> {
    return this.db.customerFavorite.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  count(customerId: string): Promise<number> {
    return this.db.customerFavorite.count({ where: { customerId } });
  }

  //COMMENT idempotent: saving a saved SKU again changes nothing
  async add(customerId: string, sku: string): Promise<void> {
    await this.db.customerFavorite.createMany({
      data: [{ customerId, sku }],
      skipDuplicates: true,
    });
  }

  async remove(customerId: string, sku: string): Promise<void> {
    await this.db.customerFavorite.deleteMany({ where: { customerId, sku } });
  }
}

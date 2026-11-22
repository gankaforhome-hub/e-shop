import { ConflictException, Injectable } from '@nestjs/common';
import { CustomerFavorite } from '@prisma/client';
import { FavoriteRepository } from './favorite.repository';

//COMMENT a cap against abuse; far above what a shopper saves
export const MAX_FAVORITES = 500;

@Injectable()
export class FavoriteService {
  constructor(private readonly favoriteRepository: FavoriteRepository) {}

  list(customerId: string): Promise<CustomerFavorite[]> {
    return this.favoriteRepository.findAll(customerId);
  }

  /**
   * The SKU is only format-checked: the catalog is not in the database yet (P5), and the
   * storefront skips SKUs it doesn't know.
   */
  async add(customerId: string, sku: string): Promise<void> {
    if ((await this.favoriteRepository.count(customerId)) >= MAX_FAVORITES) {
      throw new ConflictException(
        `No more than ${MAX_FAVORITES} favorites per account`,
      );
    }
    await this.favoriteRepository.add(customerId, sku);
  }

  remove(customerId: string, sku: string): Promise<void> {
    return this.favoriteRepository.remove(customerId, sku);
  }
}

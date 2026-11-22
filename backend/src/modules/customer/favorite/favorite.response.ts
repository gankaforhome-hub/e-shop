import { ApiProperty } from '@nestjs/swagger';
import { CustomerFavorite } from '@prisma/client';

export class FavoriteResponse {
  @ApiProperty({ example: 'NDP-01-23' }) sku: string;
  @ApiProperty() createdAt: Date;

  constructor({ sku, createdAt }: CustomerFavorite) {
    this.sku = sku;
    this.createdAt = createdAt;
  }
}

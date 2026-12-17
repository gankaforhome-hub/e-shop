import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

//COMMENT the same pattern as the CHECK on customer_favorites.sku
export const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export class FavoriteSkuParamDto {
  @Matches(SKU_PATTERN, { message: 'sku has an invalid format' })
  @ApiProperty({ example: '001-01-007-02' })
  sku: string;
}

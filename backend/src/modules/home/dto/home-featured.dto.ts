import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

/** Two rows of four on a wide screen */
export const HOME_FEATURED_LIMIT = 8;

export class HomeFeaturedDto {
  @ApiProperty({
    description: `The home "Recommended" block, in order (max ${HOME_FEATURED_LIMIT}; the storefront shows whole rows of four); an empty list: new products automatically`,
    type: [String],
  })
  @IsArray()
  @ArrayMaxSize(HOME_FEATURED_LIMIT)
  @ArrayUnique({ message: 'productIds must not repeat' })
  @IsUUID('all', { each: true })
  productIds: string[];
}

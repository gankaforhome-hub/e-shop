import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  Matches,
  MaxLength,
} from 'class-validator';
import { SEASON_SLUG_PATTERN } from './season.dto';

export class SeasonOrderDto {
  @ApiProperty({
    description:
      'Every season slug in the new order; sortOrder becomes the 1-based position',
    type: [String],
    example: ['winter', 'spring', 'summer', 'autumn'],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ArrayUnique({ message: 'slugs must not repeat' })
  @Matches(SEASON_SLUG_PATTERN, { each: true })
  @MaxLength(50, { each: true })
  slugs: string[];
}

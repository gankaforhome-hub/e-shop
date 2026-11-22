import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, Matches, MaxLength } from 'class-validator';
import { SLUG_ENTITY_TYPES, type SlugEntityType } from './slug-redirect.writes';

export class SlugRedirectParamsDto {
  @ApiProperty({ enum: SLUG_ENTITY_TYPES, example: 'collection' })
  @IsIn(SLUG_ENTITY_TYPES)
  type: SlugEntityType;

  @ApiProperty({ description: 'The old slug', example: 'chainyky' })
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  @MaxLength(100)
  slug: string;
}

export class SlugRedirectQueryDto {
  @ApiPropertyOptional({
    description: 'Language of the address',
    enum: E_Locale,
    enumName: 'E_Locale',
    default: E_Locale.uk,
  })
  @IsOptional()
  @IsEnum(E_Locale)
  lang?: E_Locale;
}

export class SlugRedirectResponse {
  @ApiProperty({ description: 'The current slug', example: 'kettles' })
  slug: string;
}

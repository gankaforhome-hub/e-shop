import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const LOCALE_COUNT = Object.values(E_Locale).length;

export class HomeQueryDto {
  @ApiPropertyOptional({
    description: 'Language of the texts. Missing translations fall back to uk',
    enum: E_Locale,
    enumName: 'E_Locale',
    default: E_Locale.uk,
  })
  @IsOptional()
  @IsEnum(E_Locale)
  lang?: E_Locale;
}

// Empty strings are stored as null
export class HomeNewCollectionTranslationDto {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' })
  @IsEnum(E_Locale)
  languageCode: E_Locale;

  @ApiPropertyOptional({
    description:
      'Line above the collection, e.g. "Представляємо нову колекцію – Зима 2026/2027"; every language is required to switch the block on',
    type: String,
    nullable: true,
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subtitle?: string | null;

  @ApiPropertyOptional({
    description: 'Label before the collection title: "<teaser>: <collection>"',
    type: String,
    nullable: true,
    maxLength: 60,
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  teaser?: string | null;
}

//COMMENT a whole entry: a missing field is cleared, not kept
export class HomeNewCollectionDto {
  @ApiPropertyOptional({
    description: 'The collection the block shows and links to',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  collectionId?: string | null;

  @ApiPropertyOptional({
    description: 'Left photo (media id)',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  leftImageId?: string | null;

  @ApiPropertyOptional({
    description: 'Right photo (media id)',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  rightImageId?: string | null;

  @ApiPropertyOptional({
    description: 'Release date, a calendar day',
    type: String,
    format: 'date',
    nullable: true,
    example: '2027-01-01',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'releaseDate must be YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  releaseDate?: string | null;

  @ApiProperty({
    description:
      'Shown on the storefront (the one shown before is switched off); needs a collection, both photos and a subtitle in every language',
  })
  @IsBoolean()
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Texts per language, one per languageCode',
    type: [HomeNewCollectionTranslationDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LOCALE_COUNT)
  @ArrayUnique((t: HomeNewCollectionTranslationDto) => t?.languageCode, {
    message: 'translations must have one item per languageCode',
  })
  @ValidateNested({ each: true })
  @Type(() => HomeNewCollectionTranslationDto)
  translations?: HomeNewCollectionTranslationDto[];
}

export class ShownNewCollectionDto {
  @ApiProperty({
    description:
      'The entry to show on the storefront; null: none (the storefront keeps its static block)',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  id: string | null;
}

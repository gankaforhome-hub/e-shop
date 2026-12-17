import { HasUkTranslationConstraint } from '@modules/collection/dto';
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Validate,
  ValidateNested,
} from 'class-validator';

//COMMENT the same rule as the CHECK on categories.slug
export const CATEGORY_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
//COMMENT the same rule as the CHECK on categories.sku_code
export const CATEGORY_SKU_CODE_PATTERN = /^[0-9]{2}$/;
const LOCALE_COUNT = Object.values(E_Locale).length;

// A full translation: on PATCH it replaces that language's row as a whole
export class CategoryTranslationDto {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' })
  @IsEnum(E_Locale)
  languageCode: E_Locale;

  @ApiProperty({ maxLength: 100, example: 'Тарілки' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @ApiProperty({ description: 'Short text for the category card' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  @ApiPropertyOptional({
    description:
      'Alt of the image in this language; the title is used when empty',
    type: String,
    nullable: true,
    maxLength: 250,
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  imageAlt?: string | null;

  @ApiPropertyOptional({
    description:
      'Care and use shown on the pages of its products that have no text of their own',
    type: String,
    nullable: true,
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  care?: string | null;

  @ApiPropertyOptional({
    description: 'Meta title; the title is used when empty',
    type: String,
    nullable: true,
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  metaTitle?: string | null;

  @ApiPropertyOptional({
    description: 'Meta description; the description is used when empty',
    type: String,
    nullable: true,
    maxLength: 320,
  })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  metaDescription?: string | null;
}

export class CreateCategoryDto {
  @ApiProperty({ description: 'URL slug, kebab-case', example: 'plates' })
  @Matches(CATEGORY_SLUG_PATTERN, { message: 'slug must be kebab-case' })
  @MaxLength(100)
  slug: string;

  @ApiPropertyOptional({
    description: 'Visible on the storefront',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Card image (media id); null removes it',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  imageId?: string | null;

  @ApiPropertyOptional({
    description:
      'The CRM category (id from GET /admin/categories/external); null unlinks it',
    type: String,
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  externalCategoryId?: string | null;

  @ApiPropertyOptional({
    description:
      'SKU segment of its products, two digits, unique among categories; omitted on create = the next free number. Fixed once the category has products',
    type: String,
    example: '01',
  })
  @IsOptional()
  @Matches(CATEGORY_SKU_CODE_PATTERN, {
    message: 'skuCode must be two digits',
  })
  skuCode?: string;

  @ApiProperty({
    description: 'Texts per language, one per languageCode, uk required',
    type: [CategoryTranslationDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LOCALE_COUNT)
  @ArrayUnique((t: CategoryTranslationDto) => t?.languageCode, {
    message: 'translations must have one item per languageCode',
  })
  @Validate(HasUkTranslationConstraint)
  @ValidateNested({ each: true })
  @Type(() => CategoryTranslationDto)
  translations: CategoryTranslationDto[];
}

export class UpdateCategoryDto extends PartialType(
  OmitType(CreateCategoryDto, ['translations'] as const),
) {
  @ApiPropertyOptional({
    description:
      'Translations to create or replace; languages not listed stay as they are',
    type: [CategoryTranslationDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LOCALE_COUNT)
  @ArrayUnique((t: CategoryTranslationDto) => t?.languageCode, {
    message: 'translations must have one item per languageCode',
  })
  @ValidateNested({ each: true })
  @Type(() => CategoryTranslationDto)
  translations?: CategoryTranslationDto[];
}

export class CategoryOrderDto {
  @ApiProperty({
    description:
      'Every category id in the new order; sortOrder becomes the 1-based position',
    type: [String],
    format: 'uuid',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ArrayUnique({ message: 'ids must not repeat' })
  @IsUUID('all', { each: true })
  ids: string[];
}

export class CategoryQueryDto {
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

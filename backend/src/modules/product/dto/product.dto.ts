import { HasUkTranslationConstraint } from '@modules/collection/dto';
import { MAX_SALES_CHANNELS } from './sales-channel.dto';
import { applyDecorators } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import {
  E_Locale,
  E_MediaFit,
  E_ProductBadge,
  E_ProductStatus,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidateNested,
} from 'class-validator';

//COMMENT the same rules as the CHECKs in the products migration
export const PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SKU_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;
export const MAX_PAGE_SIZE = 50;
/** One row of the product page block */
export const PRODUCT_RECOMMENDATION_LIMIT = 4;
const LOCALE_COUNT = Object.values(E_Locale).length;
// Decimal(10, 2)
const MAX_NUMBER_VALUE = 99_999_999.99;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** A free row of the product page "Details" block. */
export class CharacteristicDto {
  @ApiPropertyOptional({
    description:
      'What the row describes, for the storefront to skip a row an attribute already shows (material, dishwasher…); rows typed in the CMS have none',
    maxLength: 50,
    example: 'material',
  })
  @IsOptional()
  @Matches(/^[a-z][a-zA-Z0-9_]*$/)
  @MaxLength(50)
  key?: string;

  @ApiProperty({ maxLength: 80, example: 'Матеріал' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiProperty({ maxLength: 200, example: 'Високотемпературна глина' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  value: string;
}

// A full translation: on PATCH it replaces that language's row as a whole
export class ProductTranslationDto {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' })
  @IsEnum(E_Locale)
  languageCode: E_Locale;

  @ApiProperty({ maxLength: 150 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @ApiProperty({ maxLength: 5000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description: string;

  @ApiPropertyOptional({ type: [CharacteristicDto], maxItems: 30 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => CharacteristicDto)
  characteristics?: CharacteristicDto[];

  @ApiPropertyOptional({
    description:
      'Care and use on the product page; the category text is used when empty',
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

export class ProductMediaDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  mediaId: string;

  @ApiPropertyOptional({
    enum: E_MediaFit,
    enumName: 'E_MediaFit',
    default: E_MediaFit.COVER,
  })
  @IsOptional()
  @IsEnum(E_MediaFit)
  objectFit?: E_MediaFit;
}

/**
 * One attribute of a product or a variant. Give the field of the attribute's type: `valueKeys`
 * (ENUM: one, MULTI_ENUM: one or more), `number` (NUMBER) or `flag` (BOOLEAN).
 */
export class AttributeValueDto {
  @ApiProperty({ example: 'material' })
  @IsString()
  @MaxLength(50)
  key: string;

  @ApiPropertyOptional({ type: [String], example: ['porcelain'] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  valueKeys?: string[];

  @ApiPropertyOptional({ example: 23 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(MAX_NUMBER_VALUE)
  number?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  flag?: boolean;
}

// The rules of an `attributes` list, shared by products and variants
const AttributeList = () =>
  applyDecorators(
    IsArray(),
    ArrayMaxSize(50),
    ArrayUnique((a: AttributeValueDto) => a?.key, {
      message: 'attributes must have one item per key',
    }),
    ValidateNested({ each: true }),
    Type(() => AttributeValueDto),
  );

export class VariantDto {
  @ApiPropertyOptional({
    description: 'An existing variant of this product; omitted: a new one',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ description: 'Price in kopecks (UAH)', example: 120000 })
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  price: number;

  @ApiPropertyOptional({
    description: 'Old price in kopecks, above price',
    type: Number,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  compareAtPrice?: number | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allowPreorder?: boolean;

  @ApiPropertyOptional({
    description: 'Expected date of a pre-order (YYYY-MM-DD)',
    type: String,
    nullable: true,
    example: '2026-12-20',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'preorderUntil must be a date' })
  preorderUntil?: string | null;

  @ApiPropertyOptional({
    description:
      'Units in stock. Entered in the CMS until the stock comes from the CRM (commerce-integration.md §6)',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  stock?: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  weightGrams?: number | null;

  @ApiPropertyOptional({
    description: 'Variant-level attributes (size, colour, glaze…)',
    type: [AttributeValueDto],
  })
  @IsOptional()
  @AttributeList()
  attributes?: AttributeValueDto[];

  @ApiPropertyOptional({
    description:
      'Variant gallery, ordered; only images of the product gallery. Empty: the product gallery',
    type: [String],
    format: 'uuid',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  mediaIds?: string[];
}

export class CreateProductDto {
  @ApiProperty({
    description: 'URL slug, kebab-case',
    example: 'konyushina-plate',
  })
  @Matches(PRODUCT_SLUG_PATTERN, { message: 'slug must be kebab-case' })
  @MaxLength(100)
  slug: string;

  @ApiPropertyOptional({
    enum: E_ProductStatus,
    enumName: 'E_ProductStatus',
    default: E_ProductStatus.DRAFT,
    description:
      'PUBLISHED needs: uk texts, an image, an active variant, an active category and collection',
  })
  @IsOptional()
  @IsEnum(E_ProductStatus)
  status?: E_ProductStatus;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  collectionId: string;

  @ApiPropertyOptional({
    enum: E_ProductBadge,
    enumName: 'E_ProductBadge',
    isArray: true,
    description:
      'At most one badge set by hand; sale and pre-order are computed',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1)
  @ArrayUnique()
  @IsEnum(E_ProductBadge, { each: true })
  badges?: E_ProductBadge[];

  @ApiPropertyOptional({
    description: 'The NEW badge is shown until this moment; null: no end',
    type: String,
    format: 'date-time',
    nullable: true,
  })
  @IsOptional()
  @IsISO8601()
  newUntil?: string | null;

  @ApiProperty({
    description: 'Texts per language, one per languageCode, uk required',
    type: [ProductTranslationDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LOCALE_COUNT)
  @ArrayUnique((t: ProductTranslationDto) => t?.languageCode, {
    message: 'translations must have one item per languageCode',
  })
  @Validate(HasUkTranslationConstraint)
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations: ProductTranslationDto[];

  @ApiPropertyOptional({
    description: 'Gallery, ordered; the first is the lead image',
    type: [ProductMediaDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique((m: ProductMediaDto) => m?.mediaId, {
    message: 'media must not repeat',
  })
  @ValidateNested({ each: true })
  @Type(() => ProductMediaDto)
  media?: ProductMediaDto[];

  @ApiPropertyOptional({
    description: 'Product-level attributes of its category',
    type: [AttributeValueDto],
  })
  @IsOptional()
  @AttributeList()
  attributes?: AttributeValueDto[];

  @ApiPropertyOptional({
    description: 'Variants in selector order',
    type: [VariantDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => VariantDto)
  variants?: VariantDto[];

  @ApiPropertyOptional({
    description: `"You may also like" picked by hand, ordered (max ${PRODUCT_RECOMMENDATION_LIMIT}); the storefront fills the rest`,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PRODUCT_RECOMMENDATION_LIMIT)
  @ArrayUnique({ message: 'recommendedIds must not repeat' })
  @IsUUID('all', { each: true })
  recommendedIds?: string[];

  @ApiPropertyOptional({
    description:
      'Sales channels (`GET /admin/sales-channels`); the storefront shows only products in the site channel, and publishing a product outside it needs no image or English texts',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_SALES_CHANNELS)
  @ArrayUnique({ message: 'channelIds must not repeat' })
  @IsUUID('all', { each: true })
  channelIds?: string[];
}

/**
 * Omitted fields stay as they are. `translations`: listed languages are replaced. `media`,
 * `attributes`, `variants`: the list replaces the stored one (variants by id; a stored variant
 * missing from the list is deleted, unless the CRM has it).
 */
export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, ['translations'] as const),
) {
  @ApiPropertyOptional({
    description:
      'Translations to create or replace; languages not listed stay as they are',
    type: [ProductTranslationDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LOCALE_COUNT)
  @ArrayUnique((t: ProductTranslationDto) => t?.languageCode, {
    message: 'translations must have one item per languageCode',
  })
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations?: ProductTranslationDto[];
}

//COMMENT the whole catalog in one list; 2000 UUIDs stay under the 100 KB JSON body limit
export const MAX_ORDERED_PRODUCTS = 2000;

export class ProductOrderDto {
  @ApiProperty({
    description:
      'Every product id (any status) in the new order; sortOrder becomes the 1-based position',
    type: [String],
    format: 'uuid',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ORDERED_PRODUCTS)
  @ArrayUnique({ message: 'ids must not repeat' })
  @IsUUID('all', { each: true })
  ids: string[];
}

/** Badges the CMS list filters by: the manual ones + the computed pre-order. */
export const PRODUCT_LIST_BADGES = [
  ...Object.values(E_ProductBadge),
  'PRE_ORDER',
] as const;
export type ProductListBadge = E_ProductBadge | 'PRE_ORDER';

//COMMENT CMS list columns: updated (default), created, uk title, first SKU, lowest active price
export const PRODUCT_LIST_SORTS = [
  'updated',
  'created',
  'title',
  'sku',
  'price',
] as const;
export type ProductListSort = (typeof PRODUCT_LIST_SORTS)[number];

export class AdminProductListQueryDto {
  //COMMENT part of a title (any language), a slug or a SKU
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  @ApiPropertyOptional()
  search?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ format: 'uuid' })
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ format: 'uuid' })
  collectionId?: string;

  @IsOptional()
  @IsEnum(E_ProductStatus)
  @ApiPropertyOptional({ enum: E_ProductStatus, enumName: 'E_ProductStatus' })
  status?: E_ProductStatus;

  //COMMENT NEW counts only while it is shown (before `newUntil`); PRE_ORDER is computed like on the
  //COMMENT storefront: no active variant available, one of them open for pre-order
  @IsOptional()
  @IsIn(PRODUCT_LIST_BADGES)
  @ApiPropertyOptional({ enum: PRODUCT_LIST_BADGES })
  badge?: ProductListBadge;

  //COMMENT products without texts in this language (to see what is left to translate)
  @IsOptional()
  @IsIn(['en'])
  @ApiPropertyOptional({ enum: ['en'] })
  missing?: 'en';

  //COMMENT products in this sales channel
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ format: 'uuid' })
  channelId?: string;

  //COMMENT products the CRM has no card of: never sent, first push failed or deleted in the CRM
  @IsOptional()
  @IsIn(['missing'])
  @ApiPropertyOptional({ enum: ['missing'] })
  crm?: 'missing';

  //COMMENT the CMS list only; the storefront order is `PATCH /admin/products/order`
  @IsOptional()
  @IsIn(PRODUCT_LIST_SORTS)
  @ApiPropertyOptional({ enum: PRODUCT_LIST_SORTS, default: 'updated' })
  sort?: ProductListSort;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    description: 'Default: desc for dates, asc for the rest',
  })
  dir?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ default: 1 })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  @ApiPropertyOptional({ default: 20, maximum: MAX_PAGE_SIZE })
  pageSize: number = 20;
}

import { HasUkTranslationConstraint } from '@modules/collection/dto';
import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_AttributeLevel, E_AttributeType, E_Locale } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Validate,
  ValidateNested,
} from 'class-validator';

//COMMENT the same rules as the CHECKs in the products migration
export const ATTRIBUTE_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
export const ATTRIBUTE_VALUE_KEY_PATTERN = /^[a-z0-9]+([_-][a-z0-9]+)*$/;
export const SWATCH_PATTERN = /^#[0-9a-fA-F]{6}$/;
//COMMENT units the storefront has a template for (frontend common.catalog.units)
export const ATTRIBUTE_UNITS = [
  'cm',
  'mm',
  'ml',
  'l',
  'g',
  'h',
  'pcs',
  'persons',
] as const;
export const MAX_ATTRIBUTE_VALUES = 200;
const LOCALE_COUNT = Object.values(E_Locale).length;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** A name or a label in one language. */
export class AttributeLabelDto {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' })
  @IsEnum(E_Locale)
  languageCode: E_Locale;

  @ApiProperty({ maxLength: 100, example: 'Порцеляна' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  text: string;
}

/** uk required, one row per language. */
const Labels = () =>
  applyDecorators(
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(LOCALE_COUNT),
    ArrayUnique((label: AttributeLabelDto) => label.languageCode),
    Validate(HasUkTranslationConstraint),
    ValidateNested({ each: true }),
    Type(() => AttributeLabelDto),
  );

export class CreateAttributeValueDto {
  @ApiProperty({
    description: 'Language-agnostic key, never changes',
    example: 'forest_red',
    maxLength: 50,
  })
  @Matches(ATTRIBUTE_VALUE_KEY_PATTERN, {
    message: 'valueKey must be lowercase latin, digits, _ or -',
  })
  @MaxLength(50)
  valueKey: string;

  @ApiPropertyOptional({
    description: 'Colour of a colour / glaze value, CSS hex',
    type: String,
    nullable: true,
    example: '#8a3b2e',
  })
  @IsOptional()
  @Matches(SWATCH_PATTERN, { message: 'swatch must be a #rrggbb colour' })
  swatch?: string | null;

  @ApiProperty({ type: [AttributeLabelDto] })
  @Labels()
  labels: AttributeLabelDto[];
}

export class UpdateAttributeValueDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: '#8a3b2e' })
  @IsOptional()
  @Matches(SWATCH_PATTERN, { message: 'swatch must be a #rrggbb colour' })
  swatch?: string | null;

  @ApiPropertyOptional({
    type: [AttributeLabelDto],
    description: 'Replaces every label',
  })
  @IsOptional()
  @Labels()
  labels?: AttributeLabelDto[];
}

export class CreateAttributeDto {
  @ApiProperty({
    description:
      'camelCase key, never changes; it is the storefront filter parameter (?material=)',
    example: 'material',
    maxLength: 50,
  })
  @Matches(ATTRIBUTE_KEY_PATTERN, {
    message: 'key must be camelCase latin letters and digits',
  })
  @MaxLength(50)
  key: string;

  @ApiProperty({ enum: E_AttributeType, enumName: 'E_AttributeType' })
  @IsEnum(E_AttributeType)
  type: E_AttributeType;

  @ApiProperty({
    enum: E_AttributeLevel,
    enumName: 'E_AttributeLevel',
    description: 'VARIANT: only ENUM or NUMBER (what tells the SKUs apart)',
  })
  @IsEnum(E_AttributeLevel)
  level: E_AttributeLevel;

  @ApiPropertyOptional({
    enum: ATTRIBUTE_UNITS,
    nullable: true,
    description: 'NUMBER only',
  })
  @IsOptional()
  @IsIn(ATTRIBUTE_UNITS)
  unit?: (typeof ATTRIBUTE_UNITS)[number] | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiProperty({ type: [AttributeLabelDto] })
  @Labels()
  names: AttributeLabelDto[];

  @ApiPropertyOptional({
    type: [CreateAttributeValueDto],
    description: 'ENUM / MULTI_ENUM only, in this order',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_ATTRIBUTE_VALUES)
  @ArrayUnique((value: CreateAttributeValueDto) => value.valueKey)
  @ValidateNested({ each: true })
  @Type(() => CreateAttributeValueDto)
  values?: CreateAttributeValueDto[];
}

//COMMENT key, type and level never change: products already store values by them
export class UpdateAttributeDto {
  @ApiPropertyOptional({ enum: ATTRIBUTE_UNITS, nullable: true })
  @IsOptional()
  @IsIn([...ATTRIBUTE_UNITS, null])
  unit?: (typeof ATTRIBUTE_UNITS)[number] | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional({
    type: [AttributeLabelDto],
    description: 'Replaces every name',
  })
  @IsOptional()
  @Labels()
  names?: AttributeLabelDto[];
}

export class AttributeOrderDto {
  @ApiProperty({
    type: [String],
    description: 'Every attribute key in the new order',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @Matches(ATTRIBUTE_KEY_PATTERN, { each: true })
  keys: string[];
}

export class AttributeValueOrderDto {
  @ApiProperty({
    type: [String],
    description: 'Every value id of the attribute in the new order',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ATTRIBUTE_VALUES)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  ids: string[];
}

export class CategoryAttributesDto {
  @ApiProperty({
    type: [String],
    description:
      'The attributes of the category in form and filter order; the list replaces the current one',
  })
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @Matches(ATTRIBUTE_KEY_PATTERN, { each: true })
  keys: string[];
}

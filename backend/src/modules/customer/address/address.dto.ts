import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

//COMMENT the storefront's own vocabulary (`entities/order/model/types.ts`), mapped to DB enums
export const ADDRESS_REGIONS = ['ua', 'international'] as const;
export type AddressRegion = (typeof ADDRESS_REGIONS)[number];

export const ADDRESS_METHODS = [
  'nova_poshta_branch',
  'nova_poshta_locker',
  'nova_poshta_courier',
  'scheduled_courier',
  'international',
] as const;
export type AddressMethod = (typeof ADDRESS_METHODS)[number];

//COMMENT the same rules as the storefront form (`features/manage-addresses/model/address.schema.ts`)
const NAME_PATTERN = /^\p{L}[\p{L}\s'’ʼ-]*$/u;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
//COMMENT blank optional text → null, so "not applicable" has one shape
const trimToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

/** Body of `POST /user/me/addresses` and `PUT /user/me/addresses/:id` (a full replacement). */
export class AddressDto {
  @IsIn(ADDRESS_REGIONS)
  @ApiProperty({ enum: ADDRESS_REGIONS })
  region: AddressRegion;

  @IsIn(ADDRESS_METHODS)
  @ApiProperty({ enum: ADDRESS_METHODS })
  deliveryMethod: AddressMethod;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(NAME_PATTERN, { message: 'firstName has invalid characters' })
  @ApiProperty({ example: 'Olena' })
  firstName: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(NAME_PATTERN, { message: 'lastName has invalid characters' })
  @ApiProperty({ example: 'Kovalenko' })
  lastName: string;

  @Matches(/^\+[1-9]\d{7,14}$/, { message: 'phone must be in E.164 format' })
  @IsPhoneNumber(undefined, { message: 'phone is not a valid number' })
  @ApiProperty({ example: '+380671234567' })
  phone: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @ApiProperty({ example: 'Kyiv' })
  city: string;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({
    nullable: true,
    description: 'Nova Poshta branch / locker',
  })
  npPoint?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @ApiPropertyOptional({ nullable: true })
  street?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @ApiPropertyOptional({ nullable: true })
  house?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @ApiPropertyOptional({ nullable: true })
  flat?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @ApiPropertyOptional({ nullable: true, description: 'International only' })
  country?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @Matches(POSTAL_CODE_PATTERN, { message: 'postalCode has an invalid format' })
  @ApiPropertyOptional({ nullable: true })
  postalCode?: string | null;

  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({
    nullable: true,
    description: 'International address line',
  })
  address?: string | null;

  @IsBoolean()
  @ApiProperty()
  isDefault: boolean;
}

export class AddressIdParamDto {
  @IsUUID()
  @ApiProperty()
  id: string;
}

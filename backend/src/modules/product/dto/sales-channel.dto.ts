import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const MAX_SALES_CHANNELS = 100;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class SalesChannelDto {
  @ApiProperty({
    description:
      'Name shown in the CMS and sent to the CRM; unique, case ignored',
    maxLength: 60,
    example: 'Instagram',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  name: string;

  @ApiPropertyOptional({
    description:
      'A comment for the team (address, who runs it…); CMS only. Empty or null clears it',
    maxLength: 500,
    type: String,
    nullable: true,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  description?: string | null;
}

export class SalesChannelOrderDto {
  @ApiProperty({
    description:
      'Every channel id in the new order; sortOrder becomes the 1-based position',
    type: [String],
    format: 'uuid',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SALES_CHANNELS)
  @ArrayUnique({ message: 'ids must not repeat' })
  @IsUUID('all', { each: true })
  ids: string[];
}

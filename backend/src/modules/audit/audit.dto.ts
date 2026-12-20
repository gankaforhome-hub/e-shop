import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const MAX_AUDIT_PAGE_SIZE = 100;

//COMMENT dates only (YYYY-MM-DD): the CMS filters by days
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class AuditListQueryDto {
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Staff user who acted' })
  actorId?: string;

  //COMMENT the part of `action` before the first dot: product, staff, cms, crm…
  @IsOptional()
  @Matches(/^[a-z_]{1,40}$/)
  @ApiPropertyOptional({ example: 'product' })
  group?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @ApiPropertyOptional({ description: 'Id (or slug) of the changed object' })
  targetId?: string;

  @IsOptional()
  @Matches(DATE)
  @IsISO8601({ strict: true })
  @ApiPropertyOptional({ example: '2026-12-01', description: 'From, UTC' })
  from?: string;

  @IsOptional()
  @Matches(DATE)
  @IsISO8601({ strict: true })
  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'To, including that whole day, UTC',
  })
  to?: string;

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
  @Max(MAX_AUDIT_PAGE_SIZE)
  @ApiPropertyOptional({ default: 50, maximum: MAX_AUDIT_PAGE_SIZE })
  pageSize: number = 50;
}

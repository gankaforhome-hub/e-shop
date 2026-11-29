import { ApiProperty } from '@nestjs/swagger';
import { E_AttributeLevel, E_AttributeType } from '@prisma/client';
import { LocalizedTextResponse } from './product.responses';

export class PublicAttributeValueResponse {
  @ApiProperty({ example: 'porcelain' }) valueKey: string;
  @ApiProperty({ type: String, nullable: true, example: '#ff0019' })
  swatch: string | null;
  @ApiProperty() sortOrder: number;
  @ApiProperty({ type: [LocalizedTextResponse] })
  labels: LocalizedTextResponse[];
}

export class PublicAttributeCategoryResponse {
  @ApiProperty({ example: 'plates' }) slug: string;
  @ApiProperty({ description: 'Position among the category’s attributes' })
  sortOrder: number;
}

/** One attribute of the dictionary as the storefront needs it (filters, labels). */
export class PublicAttributeResponse {
  @ApiProperty({ example: 'material' }) key: string;
  @ApiProperty({ enum: E_AttributeType, enumName: 'E_AttributeType' })
  type: E_AttributeType;
  @ApiProperty({ enum: E_AttributeLevel, enumName: 'E_AttributeLevel' })
  level: E_AttributeLevel;
  @ApiProperty({ type: String, nullable: true, example: 'cm' })
  unit: string | null;
  @ApiProperty({ description: 'Shown as a catalog filter group' })
  isFilterable: boolean;
  @ApiProperty() sortOrder: number;
  @ApiProperty({ type: [LocalizedTextResponse] })
  names: LocalizedTextResponse[];
  @ApiProperty({ type: [PublicAttributeValueResponse] })
  values: PublicAttributeValueResponse[];
  @ApiProperty({
    type: [PublicAttributeCategoryResponse],
    description: 'Visible categories that have the attribute',
  })
  categories: PublicAttributeCategoryResponse[];
}

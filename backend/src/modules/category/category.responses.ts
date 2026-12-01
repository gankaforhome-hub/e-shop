import { MediaResponse, PublicMediaResponse } from '@modules/media/responses';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';

export class CategoryTranslationResponse {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' }) languageCode: E_Locale;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ type: String, nullable: true }) imageAlt: string | null;
  @ApiProperty({ type: String, nullable: true }) care: string | null;
  @ApiProperty({ type: String, nullable: true }) metaTitle: string | null;
  @ApiProperty({ type: String, nullable: true }) metaDescription: string | null;
}

/** The CRM category a site category is linked to. */
export class CategoryExternalLinkResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'keycrm' }) provider: string;
  @ApiProperty() externalId: string;
  @ApiProperty({ description: 'Name in the CRM (read-only)' }) name: string;
  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Set when the last complete import no longer had it',
  })
  missingAt: Date | null;
}

export class AdminCategoryResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty() sortOrder: number;
  @ApiProperty() isActive: boolean;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'SKU segment of its products',
  })
  skuCode: string | null;
  @ApiProperty({ description: 'Products in this category (any status)' })
  productCount: number;
  @ApiProperty({ type: MediaResponse, nullable: true })
  image: MediaResponse | null;
  @ApiProperty({ type: CategoryExternalLinkResponse, nullable: true })
  external: CategoryExternalLinkResponse | null;
  @ApiProperty({ type: [CategoryTranslationResponse] })
  translations: CategoryTranslationResponse[];
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}

/** A row of the CRM mirror and the site category it feeds, if any. */
export class ExternalCategoryResponse extends CategoryExternalLinkResponse {
  @ApiProperty() lastSeenAt: Date;
  @ApiPropertyOptional({
    nullable: true,
    description: 'The linked site category (uk title)',
  })
  category: { id: string; slug: string; title: string | null } | null;
}

export class ExternalCategoryListResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The configured CRM; null: the import is off',
  })
  provider: string | null;
  @ApiProperty({ type: [ExternalCategoryResponse] })
  items: ExternalCategoryResponse[];
}

export class CategoryImportResponse {
  @ApiProperty() provider: string;
  @ApiProperty({ description: 'Categories the CRM has' }) total: number;
  @ApiProperty({ description: 'New in the mirror' }) added: number;
  @ApiProperty({ description: 'Newly marked as missing' }) missing: number;
}

/** A category for the storefront, in one language (uk fallback). */
export class CategoryResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'plates' }) slug: string;
  @ApiProperty() sortOrder: number;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ type: PublicMediaResponse, nullable: true })
  image: PublicMediaResponse | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Care and use for its products without a text of their own',
  })
  care: string | null;
  @ApiProperty({ description: 'Meta title, or the title' }) metaTitle: string;
  @ApiProperty({ description: 'Meta description, or the description' })
  metaDescription: string;
}

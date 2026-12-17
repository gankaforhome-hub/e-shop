import { PublicMediaResponse } from '@modules/media/responses';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import {
  AttributeValueResponse,
  LocalizedTextResponse,
  ProductCharacteristicResponse,
} from './product.responses';

/** Storefront badges: the ones set in the CMS (`new` until its end) plus the computed `pre_order`. */
export const PUBLIC_BADGES = [
  'limited',
  'most_popular',
  'new',
  'pre_order',
] as const;
export type PublicBadge = (typeof PUBLIC_BADGES)[number];

export class PublicProductTranslationResponse {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' }) languageCode: E_Locale;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ type: [ProductCharacteristicResponse] })
  characteristics: ProductCharacteristicResponse[];
  @ApiProperty({ type: String, nullable: true }) care: string | null;
  @ApiProperty({ type: String, nullable: true }) metaTitle: string | null;
  @ApiProperty({ type: String, nullable: true }) metaDescription: string | null;
}

export class PublicProductMediaResponse {
  @ApiProperty({ type: PublicMediaResponse }) image: PublicMediaResponse;
  @ApiProperty({ enum: ['cover', 'contain'] }) objectFit: 'cover' | 'contain';
}

export class PublicAttributeLabelResponse {
  @ApiProperty() valueKey: string;
  @ApiProperty({ type: String, nullable: true }) swatch: string | null;
  @ApiProperty({ type: [LocalizedTextResponse] })
  labels: LocalizedTextResponse[];
}

/** A variant attribute with its names and value labels in every language (selector, colour swatches). */
export class PublicVariantAttributeResponse extends AttributeValueResponse {
  @ApiProperty({ type: [LocalizedTextResponse] })
  names: LocalizedTextResponse[];
  @ApiPropertyOptional({ type: [PublicAttributeLabelResponse] })
  values?: PublicAttributeLabelResponse[];
}

export class PublicVariantResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() sku: string;
  @ApiProperty({ description: 'Kopecks (UAH)' }) price: number;
  @ApiProperty({ type: Number, nullable: true }) compareAtPrice: number | null;
  @ApiProperty({
    description: 'Units that can be sold: stock minus the site reserve',
  })
  available: number;
  @ApiProperty() allowPreorder: boolean;
  @ApiProperty({ type: String, nullable: true, example: '2026-12-20' })
  preorderUntil: string | null;
  @ApiProperty({ type: Number, nullable: true }) weightGrams: number | null;
  @ApiProperty({ type: [PublicVariantAttributeResponse] })
  attributes: PublicVariantAttributeResponse[];
  @ApiProperty({
    type: [String],
    description: 'Ordered; empty: the product gallery',
  })
  mediaIds: string[];
}

/** A published product with the texts of every language (the storefront search needs them all). */
export class PublicProductResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty({ description: 'First publication' }) publishedAt: Date;
  @ApiProperty() categorySlug: string;
  @ApiProperty() collectionSlug: string;
  @ApiProperty() skuSequence: number;
  @ApiProperty({ enum: PUBLIC_BADGES, isArray: true }) badges: PublicBadge[];
  @ApiProperty({ type: [PublicProductTranslationResponse] })
  translations: PublicProductTranslationResponse[];
  @ApiProperty({
    type: [PublicProductMediaResponse],
    description: 'The first is the lead image',
  })
  media: PublicProductMediaResponse[];
  @ApiProperty({ type: [AttributeValueResponse] })
  attributes: AttributeValueResponse[];
  @ApiProperty({
    type: [PublicVariantResponse],
    description: 'Active ones, selector order',
  })
  variants: PublicVariantResponse[];
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Place in the home "Recommended" block picked in the CMS (0 first); null: not pinned',
  })
  homePosition: number | null;
  @ApiProperty({
    type: [String],
    description:
      '"You may also like" picked in the CMS, ordered; ids of hidden products may appear',
  })
  recommendedIds: string[];
}

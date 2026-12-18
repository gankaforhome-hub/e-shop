import { MediaResponse } from '@modules/media/responses';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PRODUCT_AVAILABILITY,
  type ProductAvailability,
} from './lib/availability';
import { SalesChannelRefResponse } from './sales-channel.responses';
import {
  E_AttributeLevel,
  E_AttributeType,
  E_Locale,
  E_MediaFit,
  E_ProductBadge,
  E_ProductStatus,
} from '@prisma/client';

export class LocalizedTextResponse {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' }) languageCode: E_Locale;
  @ApiProperty() text: string;
}

export class AttributeValueOptionResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'porcelain' }) valueKey: string;
  @ApiProperty({ type: String, nullable: true, example: '#ff0019' })
  swatch: string | null;
  @ApiProperty() sortOrder: number;
  @ApiProperty({ type: [LocalizedTextResponse] })
  labels: LocalizedTextResponse[];
  @ApiProperty({
    description:
      'Products and variants that store it (a used value can not be deleted)',
  })
  usageCount: number;
}

export class AttributeCategoryResponse {
  @ApiProperty({ format: 'uuid' }) categoryId: string;
  @ApiProperty({ description: 'Position in that category’s form' })
  sortOrder: number;
}

/** An attribute of the dictionary with its values and the categories that use it. */
export class AttributeResponse {
  @ApiProperty({ example: 'material' }) key: string;
  @ApiProperty({ enum: E_AttributeType, enumName: 'E_AttributeType' })
  type: E_AttributeType;
  @ApiProperty({ enum: E_AttributeLevel, enumName: 'E_AttributeLevel' })
  level: E_AttributeLevel;
  @ApiProperty({ type: String, nullable: true, example: 'cm' })
  unit: string | null;
  @ApiProperty() isFilterable: boolean;
  @ApiProperty() sortOrder: number;
  @ApiProperty({ type: [LocalizedTextResponse] })
  names: LocalizedTextResponse[];
  @ApiProperty({ type: [AttributeValueOptionResponse] })
  values: AttributeValueOptionResponse[];
  @ApiProperty({ type: [AttributeCategoryResponse] })
  categories: AttributeCategoryResponse[];
  @ApiProperty({
    description:
      'Stored values of products and variants (a used attribute can not be deleted)',
  })
  usageCount: number;
}

/** A stored attribute: the field of its type is set. */
export class AttributeValueResponse {
  @ApiProperty() key: string;
  @ApiPropertyOptional({ type: [String] }) valueKeys?: string[];
  @ApiPropertyOptional() number?: number;
  @ApiPropertyOptional() flag?: boolean;
}

export class ProductCharacteristicResponse {
  @ApiPropertyOptional() key?: string;
  @ApiProperty() name: string;
  @ApiProperty() value: string;
}

export class ProductTranslationResponse {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' }) languageCode: E_Locale;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ type: [ProductCharacteristicResponse] })
  characteristics: ProductCharacteristicResponse[];
  @ApiProperty({ type: String, nullable: true }) care: string | null;
  @ApiProperty({ type: String, nullable: true }) metaTitle: string | null;
  @ApiProperty({ type: String, nullable: true }) metaDescription: string | null;
}

export class ProductMediaResponse {
  @ApiProperty({ type: MediaResponse }) media: MediaResponse;
  @ApiProperty({ enum: E_MediaFit, enumName: 'E_MediaFit' })
  objectFit: E_MediaFit;
}

export class AdminVariantResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() sku: string;
  @ApiProperty({
    description: 'Sent to the CRM: SKU and attributes are read-only',
  })
  skuLocked: boolean;
  @ApiProperty({ description: 'Kopecks (UAH)' }) price: number;
  @ApiProperty({ type: Number, nullable: true }) compareAtPrice: number | null;
  @ApiProperty() sortOrder: number;
  @ApiProperty() isActive: boolean;
  @ApiProperty() allowPreorder: boolean;
  @ApiProperty({ type: String, nullable: true, example: '2026-12-20' })
  preorderUntil: string | null;
  @ApiProperty({
    description:
      'Copy of the CRM stock (entered in the CMS only without a CRM)',
  })
  stock: number;
  @ApiProperty({ description: "Held by the CRM's orders" }) crmReserved: number;
  @ApiProperty({ description: 'Held by unpaid site orders' }) reserved: number;
  @ApiProperty({ type: Number, nullable: true }) weightGrams: number | null;
  @ApiProperty({ type: [AttributeValueResponse] })
  attributes: AttributeValueResponse[];
  @ApiProperty({ type: [String], format: 'uuid' }) mediaIds: string[];
}

export class ProductCategoryRefResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty({ type: String, nullable: true, description: 'uk title' })
  title: string | null;
  @ApiProperty({ type: String, nullable: true }) skuCode: string | null;
}

export class ProductCollectionRefResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty({ type: String, nullable: true, description: 'uk title' })
  title: string | null;
  @ApiProperty({ example: '001' }) skuPrefix: string;
}

export const CRM_STATES = [
  'off',
  'none',
  'pending',
  'synced',
  'failed',
  'gone',
] as const;
export type CrmState = (typeof CRM_STATES)[number];

export class ProductCrmResponse {
  @ApiProperty({
    enum: CRM_STATES,
    description:
      'off: no CRM configured; none: never queued (saved before the CRM was connected, archived or without an active variant); pending: queued or running; synced: the CRM has the last change; failed: gave up after retries; gone: the reconciliation found offers deleted in the CRM (their SKUs in `error`), a save or "Send again" creates them again',
  })
  state: CrmState;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Last error of the CRM (also while retrying)',
  })
  error: string | null;
  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Last successful push',
  })
  syncedAt: Date | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: "The CRM's product id",
  })
  externalId: string | null;
}

export class AdminProductResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty({ enum: E_ProductStatus, enumName: 'E_ProductStatus' })
  status: E_ProductStatus;
  @ApiProperty({
    description: 'In the site channel: the storefront may show it',
  })
  showOnSite: boolean;
  @ApiProperty({
    type: [SalesChannelRefResponse],
    description: 'Sales channels, the site included, in the channel order',
  })
  channels: SalesChannelRefResponse[];
  @ApiProperty({ type: ProductCategoryRefResponse })
  category: ProductCategoryRefResponse;
  @ApiProperty({ type: ProductCollectionRefResponse })
  collection: ProductCollectionRefResponse;
  @ApiProperty({
    description: 'Product number in its collection (SKU segment)',
  })
  skuSequence: number;
  @ApiProperty({
    enum: E_ProductBadge,
    enumName: 'E_ProductBadge',
    isArray: true,
  })
  badges: E_ProductBadge[];
  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'NEW is shown until this moment; null: no end',
  })
  newUntil: Date | null;
  @ApiProperty({ type: Date, nullable: true }) publishedAt: Date | null;
  @ApiProperty({ type: [ProductTranslationResponse] })
  translations: ProductTranslationResponse[];
  @ApiProperty({ type: [ProductMediaResponse] }) media: ProductMediaResponse[];
  @ApiProperty({ type: [AttributeValueResponse] })
  attributes: AttributeValueResponse[];
  @ApiProperty({ type: [AdminVariantResponse] })
  variants: AdminVariantResponse[];
  @ApiProperty({
    type: [String],
    description: '"You may also like" picked by hand, ordered',
  })
  recommendedIds: string[];
  @ApiProperty({ type: ProductCrmResponse }) crm: ProductCrmResponse;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}

export class AdminProductListItem {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() slug: string;
  @ApiProperty({ enum: E_ProductStatus, enumName: 'E_ProductStatus' })
  status: E_ProductStatus;
  @ApiProperty({
    description: 'In the site channel: the storefront may show it',
  })
  showOnSite: boolean;
  @ApiProperty({
    type: [SalesChannelRefResponse],
    description: 'Sales channels, the site included, in the channel order',
  })
  channels: SalesChannelRefResponse[];
  @ApiProperty({ type: String, nullable: true, description: 'uk title' })
  title: string | null;
  @ApiProperty({ description: 'Has English texts' }) hasEnglish: boolean;
  @ApiProperty({
    type: MediaResponse,
    nullable: true,
    description: 'Lead image',
  })
  image: MediaResponse | null;
  @ApiProperty({ type: ProductCategoryRefResponse })
  category: ProductCategoryRefResponse;
  @ApiProperty({ type: ProductCollectionRefResponse })
  collection: ProductCollectionRefResponse;
  @ApiProperty({ type: [String], description: 'SKUs in selector order' })
  skus: string[];
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Lowest active price, kopecks',
  })
  minPrice: number | null;
  @ApiProperty({ type: Number, nullable: true }) maxPrice: number | null;
  @ApiProperty({
    enum: PRODUCT_AVAILABILITY,
    description:
      'Active variants as the storefront sees them: stock left (in_stock), else pre-order (pre_order), else out_of_stock',
  })
  availability: ProductAvailability;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}

export class AdminProductOrderResponse {
  @ApiProperty({
    type: [AdminProductListItem],
    description: 'Every product in the storefront order',
  })
  items: AdminProductListItem[];
}

export class AdminProductListResponse {
  @ApiProperty({ type: [AdminProductListItem] }) items: AdminProductListItem[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}

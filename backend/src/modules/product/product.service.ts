import { MediaService } from '@modules/media/media.service';
import { Injectable } from '@nestjs/common';
import { E_Locale, E_MediaFit, E_ProductBadge } from '@prisma/client';
import { toAttributeResponses } from './lib/attribute-values';
import {
  type ProductCharacteristic,
  ProductRepository,
  type PublicProduct,
} from './product.repository';
import {
  type PublicBadge,
  PublicProductResponse,
  PublicVariantAttributeResponse,
} from './public-product.responses';

const MANUAL_BADGES: Record<E_ProductBadge, PublicBadge> = {
  NEW: 'new',
  LIMITED: 'limited',
  MOST_POPULAR: 'most_popular',
};

type Variant = PublicProduct['variants'][number];

/** Published products for the storefront, with the texts of every language. */
@Injectable()
export class ProductService {
  constructor(
    private readonly repository: ProductRepository,
    private readonly mediaService: MediaService,
  ) {}

  async findAll(): Promise<PublicProductResponse[]> {
    const now = Date.now();
    return (await this.repository.findPublished()).map(product =>
      this.toResponse(product, now),
    );
  }

  private toResponse(
    product: PublicProduct,
    now: number,
  ): PublicProductResponse {
    const ukTitle =
      product.translations.find(t => t.languageCode === E_Locale.uk)?.title ??
      product.slug;
    // Published products always have publishedAt; the fallback keeps the type honest
    const publishedAt = product.publishedAt ?? product.createdAt;
    const available = (variant: Variant) =>
      Math.max(0, variant.stock - variant.crmReserved - variant.reserved);
    const badges: PublicBadge[] = [
      ...product.badges
        // "New" ends at `newUntil` (none: until the CMS removes it)
        .filter(
          badge =>
            badge !== E_ProductBadge.NEW ||
            !product.newUntil ||
            product.newUntil.getTime() > now,
        )
        .map(badge => MANUAL_BADGES[badge]),
      // Nothing in stock, but it can be ordered ahead
      ...(product.variants.every(v => available(v) === 0) &&
      product.variants.some(v => v.allowPreorder)
        ? (['pre_order'] as const)
        : []),
    ];

    return {
      id: product.id,
      slug: product.slug,
      publishedAt,
      categorySlug: product.category.slug,
      collectionSlug: product.collection.slug,
      skuSequence: product.skuSequence,
      badges,
      translations: product.translations.map(t => ({
        languageCode: t.languageCode,
        title: t.title,
        description: t.description,
        // Written only through the DTO shape
        characteristics: t.characteristics as ProductCharacteristic[],
        care: t.care,
        metaTitle: t.metaTitle,
        metaDescription: t.metaDescription,
      })),
      media: product.media.map(m => ({
        image: this.mediaService.toPublicResponse(m.media, ukTitle),
        objectFit: m.objectFit === E_MediaFit.CONTAIN ? 'contain' : 'cover',
      })),
      attributes: toAttributeResponses(product.attributeValues),
      variants: product.variants.map(variant => ({
        id: variant.id,
        sku: variant.sku,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice,
        available: available(variant),
        allowPreorder: variant.allowPreorder,
        preorderUntil:
          variant.preorderUntil?.toISOString().slice(0, 10) ?? null,
        weightGrams: variant.weightGrams,
        attributes: this.toVariantAttributes(variant),
        mediaIds: variant.media.map(m => m.mediaId),
      })),
      homePosition: product.homeFeatured?.sortOrder ?? null,
      recommendedIds: product.recommendations.map(r => r.recommendedId),
    };
  }

  //COMMENT names and value labels ride along: the storefront builds the selector (colour names, swatches)
  private toVariantAttributes(
    variant: Variant,
  ): PublicVariantAttributeResponse[] {
    return toAttributeResponses(variant.attributeValues).map(item => {
      const rows = variant.attributeValues.filter(
        r => r.attributeKey === item.key,
      );
      const names =
        rows[0]?.attribute.translations.map(t => ({
          languageCode: t.languageCode,
          text: t.name,
        })) ?? [];
      const values = rows.flatMap(row =>
        row.value
          ? [
              {
                valueKey: row.value.valueKey,
                swatch: row.value.swatch,
                labels: row.value.translations.map(t => ({
                  languageCode: t.languageCode,
                  text: t.label,
                })),
              },
            ]
          : [],
      );
      return { ...item, names, ...(values.length > 0 && { values }) };
    });
  }
}

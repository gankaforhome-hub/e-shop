import 'server-only';

import {
  getLocalizedProducts,
  getVariantGallery,
  isVariantPurchasable,
  type LocalizedProduct,
  mapProductToCard,
  type ProductVariantTranslation,
} from '@/entities/product';
import { type Locale } from '@/shared/i18n/routing';

import { getFavoriteIds } from './get-favorite-ids';
import { type FavoriteItem } from '../model/types';

const PLACEHOLDER_IMAGE = '/images/placeholder.jpg';

/**
 * The signed-in customer's saved SKUs in `lang`, newest first. SKUs no longer in the catalog
 * are skipped. Reads cookies: call it inside `<Suspense>`.
 */
export async function getFavoriteItems(lang: Locale): Promise<FavoriteItem[]> {
  const favoriteIds = await getFavoriteIds();
  if (favoriteIds.size === 0) {
    return [];
  }

  const products = await getLocalizedProducts(lang);
  const byVariantId = new Map<
    string,
    [LocalizedProduct, ProductVariantTranslation]
  >(
    products.flatMap(product =>
      product.variants.map(
        variant => [variant.id, [product, variant]] as const,
      ),
    ),
  );

  return [...favoriteIds].flatMap((variantId): FavoriteItem[] => {
    const match = byVariantId.get(variantId);
    if (!match) {
      return [];
    }

    const [product, variant] = match;
    // The saved SKU names itself: "Plate, Forest yellow · 23 cm"
    const label = variant.options.map(option => option.value).join(' · ');
    const card = mapProductToCard(product, variant, label || undefined);

    return [
      {
        card,
        cartLine: isVariantPurchasable(variant)
          ? {
              id: variant.id,
              productId: product.id,
              variantId: variant.id,
              sku: variant.sku,
              slug: product.slug,
              title: product.title,
              locale: lang,
              variantLabel: label || undefined,
              price: variant.price,
              image:
                getVariantGallery(product, variant)[0]?.src ??
                PLACEHOLDER_IMAGE,
            }
          : null,
      },
    ];
  });
}

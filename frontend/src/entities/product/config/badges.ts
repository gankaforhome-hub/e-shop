import {
  type ProductBadge,
  type ProductBadgeStatus,
  type ProductBadgeTranslation,
} from '../model/types';

//INFO Storefront vocabulary of product badges: colour classes and labels. Which badges a product
//INFO carries comes from the API (CMS badges + computed "new" / "pre-order"). Moved from the mocks.

export const PRODUCT_BADGES: Record<ProductBadgeStatus, ProductBadge> = {
  pre_order: {
    id: 'pre_order',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  new: {
    id: 'new',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  most_popular: {
    id: 'most_popular',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  bestseller: {
    id: 'bestseller',
    color: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  limited: {
    id: 'limited',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  sale: {
    id: 'sale',
    color: 'bg-red-100 text-red-800 border-red-200',
  },
};

export const PRODUCT_BADGE_TRANSLATIONS: ProductBadgeTranslation[] = [
  { badgeId: 'pre_order', languageCode: 'uk', label: 'Передзамовлення' },
  { badgeId: 'pre_order', languageCode: 'en', label: 'Pre-order' },
  { badgeId: 'new', languageCode: 'uk', label: 'Новинка' },
  { badgeId: 'new', languageCode: 'en', label: 'New' },
  { badgeId: 'most_popular', languageCode: 'uk', label: 'Хіт продажів' },
  { badgeId: 'most_popular', languageCode: 'en', label: 'Most popular' },
  { badgeId: 'bestseller', languageCode: 'uk', label: 'Бестселер' },
  { badgeId: 'bestseller', languageCode: 'en', label: 'Bestseller' },
  { badgeId: 'limited', languageCode: 'uk', label: 'Лімітована серія' },
  { badgeId: 'limited', languageCode: 'en', label: 'Limited' },
  { badgeId: 'sale', languageCode: 'uk', label: 'Знижка' },
  { badgeId: 'sale', languageCode: 'en', label: 'Sale' },
];

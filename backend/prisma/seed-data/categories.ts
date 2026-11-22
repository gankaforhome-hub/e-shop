import { type E_Locale } from '@prisma/client';

// Demo site categories, from the storefront mocks (frontend/src/entities/category/mock). Mock ids
// (cat-*) are dropped: rows are matched by slug. No CRM link: the first import offers the CRM
// categories, and the CMS links them. The mock alts were English only, so each language gets its own.

export interface ISeedCategoryTranslation {
  title: string;
  description: string;
  imageAlt: string;
}

export interface ISeedCategory {
  slug: string;
  // Relative to frontend/public
  image: string;
  translations: Record<E_Locale, ISeedCategoryTranslation>;
}

export const SEED_CATEGORIES: ISeedCategory[] = [
  {
    slug: 'plates',
    image: '/images/category/cat-plates.webp',
    translations: {
      uk: {
        title: 'Тарілки',
        description: 'Великі та десертні тарілки з авторської кераміки',
        imageAlt: 'Керамічні тарілки',
      },
      en: {
        title: 'Plates',
        description: "Large and dessert plates with author's ceramics",
        imageAlt: 'Ceramic plates',
      },
    },
  },
  {
    slug: 'sets',
    image: '/images/category/cat-sets.webp',
    translations: {
      uk: {
        title: 'Набори',
        description: 'Готові набори для сервірування столу',
        imageAlt: 'Набори посуду',
      },
      en: {
        title: 'Sets',
        description: 'Ready sets for serving the table',
        imageAlt: 'Dinnerware sets',
      },
    },
  },
  {
    slug: 'kettles',
    image: '/images/category/cat-kettles.webp',
    translations: {
      uk: {
        title: 'Чайники',
        description: 'Керамічні та скляні чайники для заварювання',
        imageAlt: 'Керамічні чайники',
      },
      en: {
        title: 'Kettles',
        description: 'Ceramic and glass teapots for brewing',
        imageAlt: 'Ceramic kettles',
      },
    },
  },
  {
    slug: 'cups',
    image: '/images/category/cat-cups.webp',
    translations: {
      uk: {
        title: 'Чашки',
        description: 'Затишні чашки для чаю, кави та ранкових ритуалів',
        imageAlt: 'Керамічні чашки',
      },
      en: {
        title: 'Cups',
        description: 'Cozy cups for tea, coffee and morning rituals',
        imageAlt: 'Ceramic cups',
      },
    },
  },
  {
    slug: 'candlesticks',
    image: '/images/category/cat-candlesticks.webp',
    translations: {
      uk: {
        title: 'Підсвічники',
        description: 'Декоративні підсвічники для атмосферних вечорів',
        imageAlt: 'Керамічні підсвічники',
      },
      en: {
        title: 'Candlesticks',
        description: 'Decorative candlesticks for atmospheric evenings',
        imageAlt: 'Ceramic candlesticks',
      },
    },
  },
  {
    slug: 'glass',
    image: '/images/category/cat-glass.webp',
    translations: {
      uk: {
        title: 'Склянки',
        description: 'Елегантний скляний посуд для напоїв та коктейлів',
        imageAlt: 'Скляний посуд',
      },
      en: {
        title: 'Glass',
        description: 'Elegant glassware for drinks and cocktails',
        imageAlt: 'Glass collection',
      },
    },
  },
];

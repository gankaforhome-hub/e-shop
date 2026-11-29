import { type E_MediaFit, type E_ProductBadge } from '@prisma/client';

// Demo products, generated once from the storefront mocks (frontend/src/entities/product/mock/products.ts).
// Mock ids are dropped: rows are matched by slug and SKU. Prices in kopecks; the mock SKUs are kept as
// manually entered ones (favorites point at them). Duplicate images of a gallery are merged.

export type SeedAttributeValues = Record<
  string,
  string | number | boolean | string[]
>;

export interface ISeedProductTexts {
  title: string;
  description: string;
  characteristics: { key?: string; name: string; value: string }[];
}

export interface ISeedVariant {
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  allowPreorder: boolean;
  weightGrams: number | null;
  attributes: SeedAttributeValues;
  // Relative to frontend/public; images of the product gallery
  mediaFiles: string[];
}

export interface ISeedProduct {
  slug: string;
  categorySlug: string;
  collectionSlug: string;
  publishedAt: string;
  badges: E_ProductBadge[];
  media: { file: string; objectFit: E_MediaFit }[];
  attributes: SeedAttributeValues;
  translations: { uk: ISeedProductTexts; en: ISeedProductTexts };
  variants: ISeedVariant[];
}

export const SEED_PRODUCTS: ISeedProduct[] = [
  {
    slug: 'konyushina-sets-two-plates-small-and-big',
    categorySlug: 'plates',
    collectionSlug: 'konyushina',
    publishedAt: '2026-01-14T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      glazeType: 'glossy',
      material: 'porcelain',
      colorDecoration: 'hand_painted',
      plateType1: 'rimmed',
      plateType2: 'dinner',
      shape: 'round',
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Набір із двох тарілок «Конюшина» (велика та мала)',
        description:
          'Ідеальні тарілки для пасти, супів чи свіжих салатів. Ручна робота, стійкі до подряпин, можна мити в посудомийці.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Високотемпературна глина',
          },
          {
            key: 'dishwasher',
            name: 'Посудомийна машина',
            value: 'Так',
          },
        ],
      },
      en: {
        title: 'Konyushina Sets Two Plates Small and Big',
        description:
          'An ideal plate for pasta, soups or fresh salads. Handmade, scratch resistant and dishwasher safe.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'High temperature clay',
          },
          {
            key: 'dishwasher',
            name: 'Dishwasher Safe',
            value: 'Yes',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-01-23',
        price: 120000,
        compareAtPrice: 320000,
        stock: 10,
        allowPreorder: true,
        weightGrams: 2000,
        attributes: {
          diameterCm: 23,
          color: 'forest_red',
        },
        mediaFiles: [
          '/images/products/p-angels.webp',
          '/images/products/p-birds.webp',
        ],
      },
      {
        sku: 'NDP-01-27',
        price: 158000,
        compareAtPrice: null,
        stock: 10,
        allowPreorder: true,
        weightGrams: 400,
        attributes: {
          diameterCm: 27,
          color: 'forest_yellow',
        },
        mediaFiles: ['/images/products/p-eggplant.webp'],
      },
      {
        sku: 'NDP-01-23Y',
        price: 160000,
        compareAtPrice: 320000,
        stock: 10,
        allowPreorder: true,
        weightGrams: 2000,
        attributes: {
          diameterCm: 23,
          color: 'forest_yellow',
        },
        mediaFiles: [
          '/images/products/p-angels.webp',
          '/images/products/p-birds.webp',
        ],
      },
    ],
  },
  {
    slug: 'ceramic-tea-kettle-agro',
    categorySlug: 'kettles',
    collectionSlug: 'agro',
    publishedAt: '2026-01-23T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      glazeType: 'matte',
      material: 'ceramic',
      colorDecoration: 'coloured',
      isDishwasherSafe: false,
    },
    translations: {
      uk: {
        title: 'Керамічний чайник ручної роботи',
        description:
          'Затишний керамічний чайник, ідеальний для чайних церемоній та довгих теплих вечорів.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка',
          },
          {
            key: 'origin',
            name: 'Виробництво',
            value: 'Україна',
          },
        ],
      },
      en: {
        title: 'Handcrafted Ceramic Tea Kettle',
        description:
          'Cozy ceramic kettle perfect for tea ceremonies and long warm evenings.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Ceramic',
          },
          {
            key: 'origin',
            name: 'Origin',
            value: 'Ukraine',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-02-12',
        price: 195000,
        compareAtPrice: 230000,
        stock: 5,
        allowPreorder: false,
        weightGrams: 300,
        attributes: {
          volumeMl: 1000,
          servesCount: 5,
        },
        mediaFiles: ['/images/products/p-flowers.webp'],
      },
    ],
  },
  {
    slug: 'handcrafted-coffee-cup-set',
    categorySlug: 'cups',
    collectionSlug: 'royal-garden',
    publishedAt: '2026-02-01T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'ceramic',
      colorDecoration: 'coloured',
      cupType: 'coffee',
      hasSaucer: false,
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Набір чашок для еспресо в стилі Рустік',
        description:
          'Мінімалістична керамічна чашка з ергономічною ручкою для ранкового еспресо.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина',
          },
          {
            key: 'dishwasher',
            name: 'Посудомийна машина',
            value: 'Так',
          },
        ],
      },
      en: {
        title: 'Rustic Espresso Cup Set',
        description:
          'Minimalist ceramic cup with ergonomic grip for morning espresso.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay',
          },
          {
            key: 'dishwasher',
            name: 'Dishwasher Safe',
            value: 'Yes',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-03-250',
        price: 48000,
        compareAtPrice: null,
        stock: 2,
        allowPreorder: false,
        weightGrams: 300,
        attributes: {
          volumeMl: 250,
        },
        mediaFiles: [
          '/images/products/p-watermelon.webp',
          '/images/products/p-pumpking.webp',
        ],
      },
      {
        sku: 'NDP-03-300',
        price: 56000,
        compareAtPrice: null,
        stock: 6,
        allowPreorder: false,
        weightGrams: 340,
        attributes: {
          volumeMl: 300,
        },
        mediaFiles: [
          '/images/products/p-angels.webp',
          '/images/products/p-watermelon.webp',
        ],
      },
    ],
  },
  {
    slug: 'vintage-candlestick-agro',
    categorySlug: 'candlesticks',
    collectionSlug: 'botanica',
    publishedAt: '2026-02-10T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-new-year.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'soy_wax',
      waxType: 'soy',
      vesselMaterial: 'ceramic',
    },
    translations: {
      uk: {
        title: 'Високий глиняний свічник',
        description:
          'Елегантний керамічний свічник ручної роботи, створений для святкового столу.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка',
          },
          {
            key: 'height',
            name: 'Висота',
            value: '18 см',
          },
        ],
      },
      en: {
        title: 'Tall Clay Candlestick',
        description:
          'Elegant handmade ceramic candle holder designed for dinner tables.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Ceramic',
          },
          {
            key: 'height',
            name: 'Height',
            value: '18 cm',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-04-50',
        price: 89000,
        compareAtPrice: 110000,
        stock: 0,
        allowPreorder: false,
        weightGrams: 300,
        attributes: {
          burnTimeHours: 50,
          heightCm: 9,
          scent: 'scented',
        },
        mediaFiles: [
          '/images/products/p-new-year.webp',
          '/images/products/p-birds.webp',
        ],
      },
      {
        sku: 'NDP-04-75',
        price: 119000,
        compareAtPrice: null,
        stock: 4,
        allowPreorder: false,
        weightGrams: 420,
        attributes: {
          burnTimeHours: 75,
          heightCm: 11,
          scent: 'scented',
        },
        mediaFiles: [
          '/images/products/p-birds.webp',
          '/images/products/p-new-year.webp',
        ],
      },
    ],
  },
  {
    slug: 'stemmed-drinkware-glass',
    categorySlug: 'glass',
    collectionSlug: 'royal-garden',
    publishedAt: '2026-02-19T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'glass',
      colorDecoration: 'coloured',
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Текстурована склянка для напоїв',
        description:
          'Унікальна крафтова склянка для води, соків та безалкогольних напоїв.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Густе скло',
          },
          {
            key: 'dishwasher',
            name: 'Посудомийна машина',
            value: 'Так',
          },
        ],
      },
      en: {
        title: 'Textured Drinking Glass',
        description:
          'Unique artisanal glass for water, juices, and soft drinks.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Blown Glass',
          },
          {
            key: 'dishwasher',
            name: 'Dishwasher Safe',
            value: 'Yes',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-05-400',
        price: 62000,
        compareAtPrice: null,
        stock: 12,
        allowPreorder: true,
        weightGrams: 400,
        attributes: {
          volumeMl: 400,
        },
        mediaFiles: [
          '/images/products/p-pink.webp',
          '/images/products/p-eggplant.webp',
        ],
      },
      {
        sku: 'NDP-05-500',
        price: 74000,
        compareAtPrice: null,
        stock: 8,
        allowPreorder: true,
        weightGrams: 300,
        attributes: {
          volumeMl: 500,
        },
        mediaFiles: [
          '/images/products/p-eggplant.webp',
          '/images/products/p-pink.webp',
        ],
      },
    ],
  },
  {
    slug: 'dinnerware-full-set-agro',
    categorySlug: 'sets',
    collectionSlug: 'easter',
    publishedAt: '2026-02-28T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'hand_painted',
      setType: 'tea',
      setContents: ['cups', 'saucers', 'teapot'],
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Повний столовий сервіз (12 предм.)',
        description:
          'Повноцінний набір посуду, що включає супові піали, обідні та десертні тарілки.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Високотемпературна глина',
          },
          {
            key: 'pieces',
            name: 'Кількість предметів',
            value: '12 шт',
          },
        ],
      },
      en: {
        title: 'Complete Table Dinner Set (12 pcs)',
        description:
          'Complete dinnerware set including soup bowls, dinner plates, and dessert plates.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'High temperature clay',
          },
          {
            key: 'pieces',
            name: 'Items Count',
            value: '12 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-06',
        price: 840000,
        compareAtPrice: 960000,
        stock: 15,
        allowPreorder: true,
        weightGrams: 300,
        attributes: {
          servesCount: 6,
          piecesCount: 13,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'deep-pasta-plate-agro',
    categorySlug: 'plates',
    collectionSlug: 'konyushina',
    publishedAt: '2026-03-09T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      glazeType: 'matte',
      material: 'ceramic',
      colorDecoration: 'coloured',
      plateType1: 'flat',
      plateType2: 'dessert',
      shape: 'round',
      isDishwasherSafe: true,
      isMicrowaveSafe: false,
    },
    translations: {
      uk: {
        title: 'Глибока керамічна тарілка для пасти',
        description:
          'Глибока тарілка з широкими бортиками для пасти, рамену та салатів.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина',
          },
          {
            key: 'microwave',
            name: 'Мікрохвильовка',
            value: 'Так',
          },
        ],
      },
      en: {
        title: 'Deep Ceramic Pasta Plate',
        description:
          'Broad-brimmed deep ceramic plate designed for pasta, ramen, and salads.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay',
          },
          {
            key: 'microwave',
            name: 'Microwave Safe',
            value: 'Yes',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-07',
        price: 79000,
        compareAtPrice: null,
        stock: 20,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          diameterCm: 18,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'ceramic-teapot-small',
    categorySlug: 'kettles',
    collectionSlug: 'winter',
    publishedAt: '2026-03-18T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'hand_painted',
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Компактний глиняний чайник 600мл',
        description:
          'Невеликий керамічний заварник, ідеальний для індивідуального чаювання.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина',
          },
          {
            key: 'dishwasher',
            name: 'Догляд',
            value: 'Рекомендовано ручне миття',
          },
        ],
      },
      en: {
        title: 'Compact Clay Teapot 600ml',
        description:
          'Small ceramic teapot ideal for single-serving tea brewing.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay',
          },
          {
            key: 'dishwasher',
            name: 'Dishwasher Safe',
            value: 'Hand wash recommended',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-08-800',
        price: 135000,
        compareAtPrice: null,
        stock: 2,
        allowPreorder: false,
        weightGrams: 500,
        attributes: {
          volumeMl: 800,
          servesCount: 4,
        },
        mediaFiles: [
          '/images/products/p-pumpking.webp',
          '/images/products/p-birds.webp',
        ],
      },
      {
        sku: 'NDP-08-1000',
        price: 165000,
        compareAtPrice: null,
        stock: 5,
        allowPreorder: false,
        weightGrams: 640,
        attributes: {
          volumeMl: 1000,
          servesCount: 6,
        },
        mediaFiles: [
          '/images/products/p-birds.webp',
          '/images/products/p-pumpking.webp',
        ],
      },
    ],
  },
  {
    slug: 'tea-cup-with-saucer',
    categorySlug: 'cups',
    collectionSlug: 'vintage-bloom',
    publishedAt: '2026-03-27T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'hand_painted',
      cupType: 'teacup',
      hasSaucer: true,
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Чайна чашка з блюдцем',
        description:
          'Крафтова керамічна чашка у комплекті з авторським блюдцем.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка',
          },
          {
            key: 'dishwasher',
            name: 'Посудомийна машина',
            value: 'Так',
          },
        ],
      },
      en: {
        title: 'Tea Cup with Match Saucer',
        description:
          'Crafted ceramic cup accompanied by a custom matching plate saucer.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Ceramic',
          },
          {
            key: 'dishwasher',
            name: 'Dishwasher Safe',
            value: 'Yes',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-09',
        price: 69000,
        compareAtPrice: 85000,
        stock: 10,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          volumeMl: 300,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'sculptural-double-candlestick',
    categorySlug: 'candlesticks',
    collectionSlug: 'solaris',
    publishedAt: '2026-04-05T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'soy_wax',
      waxType: 'soy',
      vesselMaterial: 'porcelain',
    },
    translations: {
      uk: {
        title: 'Подвійний керамічний свічник',
        description:
          "Художній свічник на дві свічки для декору сучасного інтер'єру.",
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка ручної роботи',
          },
        ],
      },
      en: {
        title: 'Double Branch Ceramic Candlestick',
        description:
          'Artistic dual-holder candlestick for modern interior table decorations.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Handmade Ceramic',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-10',
        price: 125000,
        compareAtPrice: null,
        stock: 7,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          scent: 'unscented',
          burnTimeHours: 75,
          heightCm: 11,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'tall-water-glass-set',
    categorySlug: 'glass',
    collectionSlug: 'royal-garden',
    publishedAt: '2026-04-14T10:00:00.000Z',
    badges: ['MOST_POPULAR'],
    media: [
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-new-year.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'glass',
      colorDecoration: 'gold_platinum_trim',
      isDishwasherSafe: false,
    },
    translations: {
      uk: {
        title: 'Пара високих склянок Хайбол',
        description:
          'Пара високих склянок ручної роботи з легким хвилястим рельєфом.',
        characteristics: [
          {
            key: 'count',
            name: 'Кількість у наборі',
            value: '2 шт',
          },
        ],
      },
      en: {
        title: 'Highball Glassware Pair',
        description:
          'Pair of handcrafted tall glasses with organic subtle surface wave patterns.',
        characteristics: [
          {
            key: 'count',
            name: 'Quantity in box',
            value: '2 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-11',
        price: 98000,
        compareAtPrice: null,
        stock: 14,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          volumeMl: 400,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'breakfast-set-two-persons',
    categorySlug: 'sets',
    collectionSlug: 'lumiere',
    publishedAt: '2026-04-23T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-new-year.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'ceramic',
      colorDecoration: 'coloured',
      setType: 'coffee',
      setContents: ['cups', 'saucers'],
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Сніданковий набір на двох',
        description:
          'Включає 2 чашки, 2 піали та 2 десертні тарілки для ідеального ранку.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Кількість предметів',
            value: '6 шт',
          },
        ],
      },
      en: {
        title: 'Breakfast Set for Two',
        description:
          'Includes 2 cups, 2 bowls, and 2 dessert plates designed for morning routine.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Set items',
            value: '6 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-12',
        price: 345000,
        compareAtPrice: 410000,
        stock: 6,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          servesCount: 2,
          piecesCount: 4,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'large-serving-platters',
    categorySlug: 'plates',
    collectionSlug: 'ptahy',
    publishedAt: '2026-05-02T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'gold_platinum_trim',
      plateType1: 'flat',
      plateType2: 'serving',
      shape: 'oval',
      isDishwasherSafe: false,
      isMicrowaveSafe: false,
    },
    translations: {
      uk: {
        title: 'Овальне глиняне блюдо для подачі',
        description:
          'Велике керамічне блюдо для випічки, фруктів або основних страв.',
        characteristics: [
          {
            key: 'size',
            name: 'Розмір',
            value: '38x24 см',
          },
        ],
      },
      en: {
        title: 'Oval Clay Serving Platter',
        description:
          'Large ceramic serving platter for baked goods, fruits, or main entrees.',
        characteristics: [
          {
            key: 'size',
            name: 'Size',
            value: '38x24 cm',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-13',
        price: 185000,
        compareAtPrice: null,
        stock: 1,
        allowPreorder: false,
        weightGrams: 500,
        attributes: {
          diameterCm: 31,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'stovetop-ceramic-kettle',
    categorySlug: 'kettles',
    collectionSlug: 'winter',
    publishedAt: '2026-05-11T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'white',
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Класичний керамічний чайник Agro',
        description: "Термостійкий глиняний чайник з дерев'яною ручкою.",
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина та дерево',
          },
        ],
      },
      en: {
        title: 'Agro Classic Ceramic Kettle',
        description:
          'Heat-resistant clay kettle with natural wooden accent handle.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay & Wood',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-14',
        price: 240000,
        compareAtPrice: null,
        stock: 0,
        allowPreorder: false,
        weightGrams: 500,
        attributes: {
          volumeMl: 500,
          servesCount: 2,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'cappuccino-mug-agro',
    categorySlug: 'cups',
    collectionSlug: 'aura',
    publishedAt: '2026-05-20T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'white',
      cupType: 'espresso',
      hasSaucer: true,
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Широка чашка для капучино 350мл',
        description:
          'Широка кружка ручного гончарства, ідеальна для пишної пінки капучино.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка',
          },
        ],
      },
      en: {
        title: 'Wide Cappuccino Mug 350ml',
        description:
          'Hand-thrown wide cup engineered to retain latte art and foam.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Ceramic',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-15',
        price: 55000,
        compareAtPrice: null,
        stock: 18,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          volumeMl: 150,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'mini-candle-holder-pair',
    categorySlug: 'candlesticks',
    collectionSlug: 'agro',
    publishedAt: '2026-05-29T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'soy_wax',
      waxType: 'soy',
      vesselMaterial: 'glass',
    },
    translations: {
      uk: {
        title: 'Мініатюрні глиняні свічники (Набір з 2 шт)',
        description:
          'Пара низьких рустикальних свічників для чайних або тонких свічок.',
        characteristics: [
          {
            key: 'count',
            name: 'Кількість',
            value: '2 шт',
          },
        ],
      },
      en: {
        title: 'Miniature Clay Candlesticks (Set of 2)',
        description:
          'Pair of low-profile rustic candle holders for tea lights or thin tapers.',
        characteristics: [
          {
            key: 'count',
            name: 'Quantity',
            value: '2 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-16',
        price: 72000,
        compareAtPrice: 90000,
        stock: 8,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          scent: 'scented',
          burnTimeHours: 35,
          heightCm: 7,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'colored-tinted-glass-cup',
    categorySlug: 'glass',
    collectionSlug: 'aura',
    publishedAt: '2026-06-07T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-new-year.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'glass',
      colorDecoration: 'white',
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Бурштинова тонована склянка',
        description:
          'Крафтова склянка з тонованого скла для холодних напоїв та коктейлів.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Боросилікатне скло',
          },
        ],
      },
      en: {
        title: 'Amber Tinted Beverage Glass',
        description:
          'Handcrafted tinted glass ideal for chilled beverages and cocktails.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Borosilicate Glass',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-17',
        price: 51000,
        compareAtPrice: null,
        stock: 25,
        allowPreorder: true,
        weightGrams: 500,
        attributes: {
          volumeMl: 300,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'ceramic-tea-set-for-four',
    categorySlug: 'sets',
    collectionSlug: 'solaris',
    publishedAt: '2026-06-16T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'gold_platinum_trim',
      setType: 'dinner',
      setContents: ['plates'],
      isDishwasherSafe: false,
    },
    translations: {
      uk: {
        title: 'Чайний сервіз з чайником та 4 чашками',
        description:
          'Комплект для чайної церемонії з чайником на 1л та чотирма чашками.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Кількість предметів',
            value: '5 шт',
          },
        ],
      },
      en: {
        title: 'Complete Tea Set with Kettle & 4 Cups',
        description:
          'Matching tea ceremony set with 1L teapot and four matching ceramic cups.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Set items',
            value: '5 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-18',
        price: 390000,
        compareAtPrice: null,
        stock: 4,
        allowPreorder: true,
        weightGrams: 1000,
        attributes: {
          servesCount: 4,
          piecesCount: 12,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'small-side-dessert-plate',
    categorySlug: 'plates',
    collectionSlug: 'konyushina',
    publishedAt: '2026-06-25T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'white',
      plateType1: 'rimmed',
      plateType2: 'soup',
      shape: 'conical',
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Мала десертна тарілка',
        description:
          'Компактна кругла тарілка для десертів, закусок або подачі хліба.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина',
          },
        ],
      },
      en: {
        title: 'Small Dessert Plate',
        description:
          'Compact round plate for desserts, appetizers, or bread serving.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-19',
        price: 42000,
        compareAtPrice: null,
        stock: 11,
        allowPreorder: true,
        weightGrams: 1000,
        attributes: {
          diameterCm: 23,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'gooseneck-pour-over-kettle',
    categorySlug: 'kettles',
    collectionSlug: 'lumiere',
    publishedAt: '2026-07-04T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'glass',
      colorDecoration: 'gold_platinum_trim',
      isDishwasherSafe: false,
    },
    translations: {
      uk: {
        title: 'Керамічний чайник для пуроверу',
        description:
          'Спеціально розроблений для точного протоку води при заварюванні кави.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Кераміка',
          },
        ],
      },
      en: {
        title: 'Gooseneck Pour-Over Ceramic Kettle',
        description:
          'Designed specifically for precise water pouring during coffee brewing.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Ceramic',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-20',
        price: 285000,
        compareAtPrice: 310000,
        stock: 2,
        allowPreorder: true,
        weightGrams: 1000,
        attributes: {
          volumeMl: 1000,
          servesCount: 6,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'ceramic-matcha-bowl-cup',
    categorySlug: 'cups',
    collectionSlug: 'aura',
    publishedAt: '2026-07-13T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pumpking.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-eggplant.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'porcelain',
      colorDecoration: 'gold_platinum_trim',
      cupType: 'teacup',
      hasSaucer: true,
      isDishwasherSafe: false,
    },
    translations: {
      uk: {
        title: 'Керамічна піала Чаван для матча',
        description:
          'Традиційна піала з широким дном для збивання та пиття церемоніального чаю матча.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Глина',
          },
        ],
      },
      en: {
        title: 'Ceramic Matcha Chawan Bowl Cup',
        description:
          'Traditional wide-bottomed bowl for whisking and drinking ceremonial matcha.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Clay',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-21',
        price: 84000,
        compareAtPrice: null,
        stock: 9,
        allowPreorder: true,
        weightGrams: 1000,
        attributes: {
          volumeMl: 380,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'statement-floor-candlestick',
    categorySlug: 'candlesticks',
    collectionSlug: 'terra',
    publishedAt: '2026-07-22T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-new-year.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-flowers.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'soy_wax',
      waxType: 'soy',
      vesselMaterial: 'porcelain',
    },
    translations: {
      uk: {
        title: 'Великий підлоговий керамічний свічник',
        description:
          "Масивний свічник-колона для створення виразного акценту в інтер'єрі.",
        characteristics: [
          {
            key: 'height',
            name: 'Висота',
            value: '45 см',
          },
        ],
      },
      en: {
        title: 'Grand Floor-Standing Ceramic Candlestick',
        description:
          'Large ceramic pillar candlestick making a bold statement in living spaces.',
        characteristics: [
          {
            key: 'height',
            name: 'Height',
            value: '45 cm',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-22',
        price: 310000,
        compareAtPrice: null,
        stock: 0,
        allowPreorder: false,
        weightGrams: 300,
        attributes: {
          scent: 'scented',
          burnTimeHours: 50,
          heightCm: 9,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'ribbed-whiskey-tumbler-glass',
    categorySlug: 'glass',
    collectionSlug: 'royal-garden',
    publishedAt: '2026-07-31T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-pink.webp',
        objectFit: 'CONTAIN',
      },
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
    ],
    attributes: {
      material: 'glass',
      colorDecoration: 'hand_painted',
      isDishwasherSafe: true,
    },
    translations: {
      uk: {
        title: 'Ребрована склянка для віскі',
        description:
          'Ребрована склянка з масивним дном для віскі, коктейлів або міцних напоїв з льодом.',
        characteristics: [
          {
            key: 'material',
            name: 'Матеріал',
            value: 'Скло',
          },
        ],
      },
      en: {
        title: 'Ribbed Glass Tumbler',
        description:
          'Heavy-bottomed ribbed glass for whiskey, cocktails, or spirits on the rocks.',
        characteristics: [
          {
            key: 'material',
            name: 'Material',
            value: 'Glass',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-23',
        price: 46000,
        compareAtPrice: 58000,
        stock: 1,
        allowPreorder: true,
        weightGrams: 300,
        attributes: {
          volumeMl: 500,
        },
        mediaFiles: [],
      },
    ],
  },
  {
    slug: 'starter-tableware-duo-set',
    categorySlug: 'sets',
    collectionSlug: 'easter',
    publishedAt: '2026-08-09T10:00:00.000Z',
    badges: [],
    media: [
      {
        file: '/images/products/p-watermelon.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-birds.webp',
        objectFit: 'COVER',
      },
      {
        file: '/images/products/p-angels.webp',
        objectFit: 'CONTAIN',
      },
    ],
    attributes: {
      material: 'ceramic',
      colorDecoration: 'white',
      setType: 'combination',
      setContents: ['cups', 'plates', 'jug'],
      isDishwasherSafe: true,
      isMicrowaveSafe: true,
    },
    translations: {
      uk: {
        title: 'Набір Дует: тарілка та кружка',
        description:
          'Лаконічний набір, що складається з 1 універсальної глибокої тарілки та 1 кружки.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Кількість предметів',
            value: '2 шт',
          },
        ],
      },
      en: {
        title: 'Duo Plate & Mug Set',
        description:
          'Matching set containing 1 multipurpose deep plate and 1 mug.',
        characteristics: [
          {
            key: 'pieces',
            name: 'Set items',
            value: '2 pcs',
          },
        ],
      },
    },
    variants: [
      {
        sku: 'NDP-24',
        price: 128000,
        compareAtPrice: null,
        stock: 0,
        allowPreorder: true,
        weightGrams: 300,
        attributes: {
          servesCount: 4,
          piecesCount: 9,
        },
        mediaFiles: [],
      },
    ],
  },
];

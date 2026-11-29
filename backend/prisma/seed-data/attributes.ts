import {
  type E_AttributeLevel,
  type E_AttributeType,
  type E_Locale,
} from '@prisma/client';

// The attribute dictionary, from the storefront matrix (frontend/src/entities/product/model/attributes.ts,
// mock/attribute-translations.ts, config/catalog-filters.ts). Keys are the storefront's filter keys.
// `color` / `glaze` are the appearance axes of variants (ProductOption); their values had per-product
// labels in the mocks.

type Labels = Record<E_Locale, string>;

export interface ISeedAttributeValue {
  key: string;
  labels: Labels;
  swatch?: string;
}

export interface ISeedAttribute {
  key: string;
  type: E_AttributeType;
  level: E_AttributeLevel;
  unit?: string;
  isFilterable: boolean;
  names: Labels;
  values?: ISeedAttributeValue[];
}

const value = (key: string, uk: string, en: string, swatch?: string) => ({
  key,
  labels: { uk, en },
  swatch,
});

export const SEED_ATTRIBUTES: ISeedAttribute[] = [
  {
    key: 'material',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Матеріал', en: 'Material' },
    values: [
      value('porcelain', 'Порцеляна', 'Porcelain'),
      value('ceramic', 'Кераміка', 'Ceramic'),
      value('glass', 'Скло', 'Glass'),
      value('soy_wax', 'Соєвий віск', 'Soy wax'),
    ],
  },
  {
    key: 'glazeType',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: false,
    names: { uk: 'Глазур', en: 'Glaze' },
    values: [
      value('glossy', 'Глянцева', 'Glossy'),
      value('matte', 'Матова', 'Matte'),
    ],
  },
  {
    key: 'colorDecoration',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Колір', en: 'Colour' },
    values: [
      value('coloured', 'Кольорові', 'Coloured'),
      value('hand_painted', 'Ручний розпис', 'Hand-painted'),
      value(
        'gold_platinum_trim',
        'Золотий чи платиновий кант',
        'Gold or platinum trim',
      ),
      value('white', 'Білі', 'White'),
    ],
  },
  {
    key: 'plateType1',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Тип', en: 'Type' },
    values: [
      value('flat', 'Плоска', 'Flat'),
      value('rimmed', 'З бортиком', 'Rimmed'),
    ],
  },
  {
    key: 'plateType2',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Призначення', en: 'Purpose' },
    values: [
      value('bread', 'Хлібна', 'Bread'),
      value('dessert', 'Десертна', 'Dessert'),
      value('dinner', 'Обідня', 'Dinner'),
      value('soup', 'Супова', 'Soup'),
      value('serving', 'Сервірувальна', 'Serving'),
    ],
  },
  {
    key: 'shape',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Форма', en: 'Shape' },
    values: [
      value('round', 'Кругла', 'Round'),
      value('oval', 'Овальна', 'Oval'),
      value('conical', 'Конічна', 'Conical'),
      value('cylindrical', 'Циліндрична', 'Cylindrical'),
    ],
  },
  {
    key: 'cupType',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Тип', en: 'Type' },
    values: [
      value('teacup', 'Чайна', 'Teacup'),
      value('coffee', 'Кавова', 'Coffee'),
      value('espresso', 'Для еспресо', 'Espresso'),
    ],
  },
  {
    key: 'waxType',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Тип воску', en: 'Wax type' },
    values: [value('soy', 'Соєвий', 'Soy')],
  },
  {
    key: 'vesselMaterial',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Ємність', en: 'Vessel' },
    values: [
      value('porcelain', 'Порцеляна', 'Porcelain'),
      value('ceramic', 'Кераміка', 'Ceramic'),
      value('glass', 'Скло', 'Glass'),
    ],
  },
  {
    key: 'setType',
    type: 'ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Тип', en: 'Type' },
    values: [
      value('tea', 'Чайний', 'Tea'),
      value('coffee', 'Кавовий', 'Coffee'),
      value('dinner', 'Обідній', 'Dinner'),
      value('combination', 'Змішаний', 'Mixed'),
    ],
  },
  {
    key: 'setContents',
    type: 'MULTI_ENUM',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Склад', en: 'Contents' },
    values: [
      value('cups', 'Чашки', 'Cups'),
      value('saucers', 'Блюдця', 'Saucers'),
      value('plates', 'Тарілки', 'Plates'),
      value('teapot', 'Чайник', 'Teapot'),
      value('jug', 'Глечик', 'Jug'),
    ],
  },
  {
    key: 'isDishwasherSafe',
    type: 'BOOLEAN',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Для посудомийки', en: 'Dishwasher safe' },
  },
  {
    key: 'isMicrowaveSafe',
    type: 'BOOLEAN',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'Для мікрохвильовки', en: 'Microwave safe' },
  },
  {
    key: 'hasSaucer',
    type: 'BOOLEAN',
    level: 'PRODUCT',
    isFilterable: true,
    names: { uk: 'З блюдцем', en: 'With saucer' },
  },
  // Variant level: what tells the SKUs of a product apart
  {
    key: 'diameterCm',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'cm',
    isFilterable: true,
    names: { uk: 'Діаметр', en: 'Diameter' },
  },
  {
    key: 'volumeMl',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'ml',
    isFilterable: true,
    names: { uk: 'Об’єм', en: 'Volume' },
  },
  {
    key: 'servesCount',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'persons',
    isFilterable: true,
    names: { uk: 'Персон', en: 'Serves' },
  },
  {
    key: 'burnTimeHours',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'h',
    isFilterable: true,
    names: { uk: 'Горіння', en: 'Burn time' },
  },
  {
    key: 'heightCm',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'cm',
    isFilterable: false,
    names: { uk: 'Висота', en: 'Height' },
  },
  {
    key: 'piecesCount',
    type: 'NUMBER',
    level: 'VARIANT',
    unit: 'pcs',
    isFilterable: false,
    names: { uk: 'Предметів', en: 'Pieces' },
  },
  {
    key: 'scent',
    type: 'ENUM',
    level: 'VARIANT',
    isFilterable: true,
    names: { uk: 'Аромат', en: 'Scent' },
    values: [
      value('unscented', 'Без аромату', 'Unscented'),
      value('scented', 'Ароматизована', 'Scented'),
    ],
  },
  {
    key: 'color',
    type: 'ENUM',
    level: 'VARIANT',
    isFilterable: false,
    names: { uk: 'Колір', en: 'Color' },
    values: [
      value('forest_red', 'Лісовий червоний', 'Forest red', '#ff0019'),
      value('forest_yellow', 'Лісовий жовтий', 'Forest yellow', '#bb9900'),
    ],
  },
  {
    key: 'glaze',
    type: 'ENUM',
    level: 'VARIANT',
    isFilterable: false,
    names: { uk: 'Глазур', en: 'Glaze' },
    values: [],
  },
];

// Attributes of each category's products, in form and catalog filter order (material and colour lead)
export const SEED_CATEGORY_ATTRIBUTES: Record<string, string[]> = {
  plates: [
    'material',
    'colorDecoration',
    'plateType1',
    'plateType2',
    'diameterCm',
    'shape',
    'glazeType',
    'color',
    'glaze',
    'isDishwasherSafe',
    'isMicrowaveSafe',
  ],
  cups: [
    'material',
    'colorDecoration',
    'cupType',
    'volumeMl',
    'glazeType',
    'color',
    'glaze',
    'hasSaucer',
    'isDishwasherSafe',
    'isMicrowaveSafe',
  ],
  kettles: [
    'material',
    'colorDecoration',
    'volumeMl',
    'servesCount',
    'glazeType',
    'color',
    'glaze',
    'isDishwasherSafe',
  ],
  glass: [
    'material',
    'colorDecoration',
    'volumeMl',
    'color',
    'isDishwasherSafe',
  ],
  candlesticks: [
    'burnTimeHours',
    'scent',
    'waxType',
    'vesselMaterial',
    'material',
    'heightCm',
    'color',
  ],
  sets: [
    'material',
    'colorDecoration',
    'setType',
    'setContents',
    'servesCount',
    'piecesCount',
    'glazeType',
    'color',
    'glaze',
    'isDishwasherSafe',
    'isMicrowaveSafe',
  ],
};

// SKU segment of each seed category (products-design.md §4)
export const SEED_CATEGORY_SKU_CODES: Record<string, string> = {
  plates: 'PL',
  sets: 'ST',
  kettles: 'KT',
  cups: 'CP',
  candlesticks: 'CN',
  glass: 'GL',
};

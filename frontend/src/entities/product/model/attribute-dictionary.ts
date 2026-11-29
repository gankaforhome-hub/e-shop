import { type AttributeLevel, type AttributeType } from './attributes';

/** One value of a list attribute, resolved for a locale. */
export type CatalogAttributeValue = {
  key: string;
  label: string;
  /** Colour of a colour / glaze value, CSS hex. */
  swatch?: string;
};

/** One attribute of the CMS dictionary, resolved for a locale. */
export type CatalogAttribute = {
  key: string;
  type: AttributeType;
  level: AttributeLevel;
  /** NUMBER only: a unit code (`cm`, `ml`…), formatted by the UI templates. */
  unit?: string;
  /** Shown as a catalog filter group (in the categories that have it). */
  isFilterable: boolean;
  name: string;
  /** List values in dictionary order. */
  values: CatalogAttributeValue[];
  /** Category slug → position of the attribute in that category. */
  categories: Readonly<Record<string, number>>;
};

/** The attribute dictionary for one locale; missing texts fall back to the key. */
export type AttributeDictionary = {
  /** Dictionary order (product page specifications, variant options). */
  attributes: readonly CatalogAttribute[];
  /** `attributeKey` → name. */
  names: Readonly<Record<string, string>>;
  /** `attributeKey` → `valueKey` → label. */
  values: Readonly<Record<string, Readonly<Record<string, string>>>>;
};

export const EMPTY_ATTRIBUTE_DICTIONARY: AttributeDictionary = {
  attributes: [],
  names: {},
  values: {},
};

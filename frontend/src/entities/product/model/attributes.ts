/* ------------------------------------------------------------------ */
/* Product attributes — language-agnostic values keyed by the CMS      */
/* attribute dictionary (`GET /attributes`). Keys, values, names and   */
/* filter groups are data: a new attribute or value needs no code.     */
/* ------------------------------------------------------------------ */

export type AttributeType = 'ENUM' | 'MULTI_ENUM' | 'NUMBER' | 'BOOLEAN';

/** `PRODUCT`: shared by every SKU (material); `VARIANT`: tells SKUs apart (diameter, colour). */
export type AttributeLevel = 'PRODUCT' | 'VARIANT';

/**
 * One stored attribute: value keys of an ENUM / MULTI_ENUM (one item for an
 * ENUM), a number, or a flag.
 */
export type AttributeValue = readonly string[] | number | boolean;

/** Attributes of a product or a variant, keyed by attribute key. */
export type ProductAttributes = Readonly<Record<string, AttributeValue>>;

/** Parent-level attributes shared by every variant (material, glaze, safety…). */
export type ProductBaseAttributes = ProductAttributes;

/**
 * SKU-level attributes (price/size determinants: diameter, volume, scent…).
 * They become the variant's selectable options; appearance axes (colour,
 * glaze) are `ProductVariant.options` instead.
 */
export type VariantAttributes = ProductAttributes;

/** Units the storefront has a template for (`common.catalog.units`; backend `ATTRIBUTE_UNITS`). */
export const ATTRIBUTE_UNITS = [
  'cm',
  'mm',
  'ml',
  'l',
  'g',
  'h',
  'pcs',
  'persons',
] as const;

export type AttributeUnit = (typeof ATTRIBUTE_UNITS)[number];

export const isAttributeUnit = (unit: string): unit is AttributeUnit =>
  ATTRIBUTE_UNITS.some(known => known === unit);

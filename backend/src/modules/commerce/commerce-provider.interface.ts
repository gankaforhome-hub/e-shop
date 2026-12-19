//COMMENT the CRM behind the catalog, seen through one port: the rest of the backend never knows
//COMMENT which CRM it is. Another CRM = another class implementing this interface

export const COMMERCE_PROVIDER_TOKEN = Symbol('COMMERCE_PROVIDER');

/** The CRM was unreachable or refused the request; nothing was changed. */
export class CommerceProviderError extends Error {}

/** A category as the CRM has it. */
export interface IExternalCategory {
  /** The CRM's id, as text */
  externalId: string;
  name: string;
}

/** An offer (a variant, one SKU) the CRM has. */
export interface IExternalOfferRef {
  sku: string;
  /** The CRM's offer id, as text */
  externalId: string;
  /** The CRM's product id, as text */
  productExternalId: string;
}

/** The card part of a product the CMS sends (commerce-integration.md §3). */
export interface IProductPushCard {
  /** uk title */
  name: string;
  description: string;
  /** Public image URLs, lead first; the adapter cuts them to what the CRM takes */
  pictures: string[];
  categoryExternalId: string | null;
  /** uk title of the product's collection, for the CRM's collection field (if it has one) */
  collection: string | null;
  /** Names of the product's sales channels in their order, for the CRM's channels field */
  channels: string[];
}

/** A variant the CMS sends once; SKU and properties never change afterwards. */
export interface IOfferPush {
  sku: string;
  /** Kopecks UAH */
  price: number;
  /** uk attribute names and value labels, for people only */
  properties: { name: string; value: string }[];
  imageUrl?: string;
}

/** Stock of one offer as the CRM counts it, all warehouses together. */
export interface IExternalStock {
  sku: string;
  quantity: number;
  /** Held by the CRM's orders (every channel) */
  reserve: number;
}

/** One offer of the full CRM list (the nightly reconciliation). */
export interface IExternalOffer extends IExternalStock {
  externalId: string;
  /** Kopecks UAH */
  price: number;
  archived: boolean;
}

/** What a stock webhook names; the body is a signal, never data (the stock is read again). */
export interface IStockSignal {
  skus: string[];
  offerIds: string[];
}

export interface ICommerceProvider {
  /** Stored in `external_categories.provider` / `external_refs.provider`, e.g. "keycrm" */
  readonly name: string;
  /**
   * Every category of the CRM. Throws unless the whole list was read: a partial list would mark
   * the rest as missing.
   */
  listCategories(): Promise<IExternalCategory[]>;
  /** Creates a category in the CRM (the CMS is the source; the CRM API can't rename or delete it). */
  createCategory(name: string): Promise<IExternalCategory>;
  /** Offers with these SKUs; unknown SKUs are simply missing from the answer. */
  findOffersBySku(skus: string[]): Promise<IExternalOfferRef[]>;
  /** A product card without offers; its offers come by `addOffers`. */
  createProduct(card: IProductPushCard): Promise<{ externalId: string }>;
  updateProduct(externalId: string, card: IProductPushCard): Promise<void>;
  /**
   * Options of the CRM's channels field when it takes only listed values; null when any text goes
   * (or no such field). The CMS shows which channels the CRM still lacks.
   */
  listChannelOptions(): Promise<string[] | null>;
  /** Adds offers to a product; read their ids back with `findOffersBySku`. */
  addOffers(productExternalId: string, offers: IOfferPush[]): Promise<void>;
  /** Prices by SKU (kopecks UAH), in batches. */
  updatePrices(items: { sku: string; price: number }[]): Promise<void>;
  /** Current stock of these SKUs; unknown ones are missing from the answer. */
  getStocks(skus: string[]): Promise<IExternalStock[]>;
  /** One page of every offer, archived ones included; `next` is the page to read after it. */
  listOffers(
    page: number,
  ): Promise<{ items: IExternalOffer[]; next: number | null }>;
  /** The SKUs / offer ids a stock webhook body names (anything else is ignored). */
  parseStockWebhook(body: unknown): IStockSignal;
}

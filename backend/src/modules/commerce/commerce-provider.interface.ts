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

export interface ICommerceProvider {
  /** Stored in `external_categories.provider`, e.g. "keycrm" */
  readonly name: string;
  /**
   * Every category of the CRM. Throws unless the whole list was read: a partial list would mark
   * the rest as missing.
   */
  listCategories(): Promise<IExternalCategory[]>;
}

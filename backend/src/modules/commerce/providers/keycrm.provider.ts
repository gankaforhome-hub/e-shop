import { Logger } from '@nestjs/common';
import {
  CommerceProviderError,
  type ICommerceProvider,
  type IExternalCategory,
  type IExternalOffer,
  type IExternalOfferRef,
  type IExternalStock,
  type IOfferPush,
  type IProductPushCard,
  type IStockSignal,
} from '../commerce-provider.interface';

const PAGE_SIZE = 50; // the API maximum
//COMMENT a guard against a broken next_page_url loop: 200 pages × 50 = 10 000 categories
const MAX_PAGES = 200;
const REQUEST_TIMEOUT_MS = 15_000;
//COMMENT the API allows 20 requests a minute per key and asks for ≥ 3 s between them: 15 a minute
//COMMENT leaves room for people working in KeyCRM with the same key
const MIN_GAP_MS = 4_000;
//COMMENT a 429 names no wait time in the docs: pause a minute
const RATE_LIMIT_PAUSE_MS = 60_000;
const MAX_PICTURES = 6; // the API maximum, the first is the lead
const OFFERS_PER_REQUEST = 100; // POST /products/{id}/offers maximum
const PRICES_PER_REQUEST = 10_000; // PUT /offers maximum
//COMMENT the custom field list rarely changes: read it again after this long
const FIELDS_TTL_MS = 10 * 60_000;
//COMMENT a webhook body is small; these caps keep a hostile one from costing anything
const MAX_SIGNALS = 500;
const MAX_DEPTH = 6;

type KeyCrmCategory = { id: number; name: string; parent_id: number | null };
type KeyCrmOffer = {
  id: number;
  sku: string | null;
  product_id: number;
  price?: number;
  quantity?: number;
  in_reserve?: number;
  is_archived?: boolean;
};
type KeyCrmStock = {
  id: number;
  sku: string | null;
  quantity: number;
  reserve: number;
};
type KeyCrmField = {
  uuid: string;
  /** A "select" that takes several options */
  is_multiple?: boolean;
  type: string;
  model: string;
  options?: { value: string }[];
};

type KeyCrmPage<T> = {
  data: T[];
  next_page_url?: string | null;
};

type Method = 'GET' | 'POST' | 'PUT';

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, i * size + size),
  );

const toHryvnias = (kopecks: number) => kopecks / 100;
const toKopecks = (hryvnias: number) => Math.round(hryvnias * 100);
const normalized = (text: string) =>
  text.trim().replace(/\s+/g, ' ').toLowerCase();

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * KeyCRM OpenAPI (https://docs.keycrm.app). The format of KeyCRM stays in this file. Every request
 * of this process goes through one queue, at most one per `MIN_GAP_MS`.
 *
 * Checked on a test account (2026-11-26, commerce-integration.md §14): the first
 * `POST /products/{id}/offers` replaces the default offer of `POST /products`, so a card is created
 * without SKU and price and gets all its variants as offers; pictures stay as our public URLs;
 * `PUT /offers` changes prices by SKU but never properties; a taken SKU is 400.
 */
export class KeyCrmProvider implements ICommerceProvider {
  readonly name = 'keycrm';
  private readonly logger = new Logger(KeyCrmProvider.name);
  private queue: Promise<unknown> = Promise.resolve();
  private nextAt = 0;
  private fields: { at: number; list: KeyCrmField[] } | null = null;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
    /** uuid of the product custom field for the collection (`KEYCRM_COLLECTION_FIELD`) */
    private readonly collectionField?: string,
    /** uuid of the product custom field for the sales channels (`KEYCRM_CHANNELS_FIELD`) */
    private readonly channelsField?: string,
  ) {}

  async listCategories(): Promise<IExternalCategory[]> {
    const categories: IExternalCategory[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const { data, next_page_url } = await this.request<
        KeyCrmPage<KeyCrmCategory>
      >(`/products/categories?limit=${PAGE_SIZE}&page=${page}`);
      categories.push(
        ...data.map(({ id, name }) => ({ externalId: String(id), name })),
      );
      if (!next_page_url || data.length === 0) {
        return categories;
      }
    }
    throw new CommerceProviderError('KeyCRM: too many category pages');
  }

  async createCategory(name: string): Promise<IExternalCategory> {
    const { id, name: created } = await this.request<KeyCrmCategory>(
      '/products/categories',
      { method: 'POST', body: { name } },
    );
    return { externalId: String(id), name: created };
  }

  async findOffersBySku(skus: string[]): Promise<IExternalOfferRef[]> {
    const found: IExternalOfferRef[] = [];
    for (const part of chunk([...new Set(skus)], PAGE_SIZE)) {
      const filter = part.map(encodeURIComponent).join(',');
      const { data } = await this.request<KeyCrmPage<KeyCrmOffer>>(
        `/offers?limit=${PAGE_SIZE}&filter[sku]=${filter}`,
      );
      for (const offer of data) {
        if (offer.sku && part.includes(offer.sku)) {
          found.push({
            sku: offer.sku,
            externalId: String(offer.id),
            productExternalId: String(offer.product_id),
          });
        }
      }
    }
    return found;
  }

  async createProduct(card: IProductPushCard): Promise<{ externalId: string }> {
    const { id } = await this.request<{ id: number }>('/products', {
      method: 'POST',
      body: { ...(await this.toCard(card)), currency_code: 'UAH' },
    });
    return { externalId: String(id) };
  }

  async updateProduct(
    externalId: string,
    card: IProductPushCard,
  ): Promise<void> {
    await this.request(`/products/${encodeURIComponent(externalId)}`, {
      method: 'PUT',
      body: await this.toCard(card),
    });
  }

  async addOffers(
    productExternalId: string,
    offers: IOfferPush[],
  ): Promise<void> {
    for (const part of chunk(offers, OFFERS_PER_REQUEST)) {
      await this.request(
        `/products/${encodeURIComponent(productExternalId)}/offers`,
        {
          method: 'POST',
          body: {
            offers: part.map(offer => ({
              sku: offer.sku,
              price: toHryvnias(offer.price),
              ...(offer.properties.length > 0 && {
                properties: offer.properties,
              }),
              ...(offer.imageUrl && { image_url: offer.imageUrl }),
            })),
          },
        },
      );
    }
  }

  async updatePrices(items: { sku: string; price: number }[]): Promise<void> {
    for (const part of chunk(items, PRICES_PER_REQUEST)) {
      await this.request('/offers', {
        method: 'PUT',
        body: {
          offers: part.map(({ sku, price }) => ({
            sku,
            price: toHryvnias(price),
          })),
        },
      });
    }
  }

  async getStocks(skus: string[]): Promise<IExternalStock[]> {
    const stocks: IExternalStock[] = [];
    for (const part of chunk([...new Set(skus)], PAGE_SIZE)) {
      const filter = part.map(encodeURIComponent).join(',');
      const { data } = await this.request<KeyCrmPage<KeyCrmStock>>(
        `/offers/stocks?limit=${PAGE_SIZE}&filter[offers_sku]=${filter}`,
      );
      for (const row of data) {
        if (row.sku && part.includes(row.sku)) {
          stocks.push({
            sku: row.sku,
            quantity: Math.max(0, Math.floor(row.quantity ?? 0)),
            reserve: Math.max(0, Math.floor(row.reserve ?? 0)),
          });
        }
      }
    }
    return stocks;
  }

  async listOffers(
    page: number,
  ): Promise<{ items: IExternalOffer[]; next: number | null }> {
    const { data, next_page_url } = await this.request<KeyCrmPage<KeyCrmOffer>>(
      `/offers?limit=${PAGE_SIZE}&page=${page}&sort=id`,
    );
    return {
      items: data.flatMap(offer =>
        offer.sku
          ? [
              {
                sku: offer.sku,
                externalId: String(offer.id),
                price: toKopecks(offer.price ?? 0),
                quantity: Math.max(0, Math.floor(offer.quantity ?? 0)),
                reserve: Math.max(0, Math.floor(offer.in_reserve ?? 0)),
                archived: !!offer.is_archived,
              },
            ]
          : [],
      ),
      next: next_page_url && data.length > 0 ? page + 1 : null,
    };
  }

  //COMMENT the knowledge base names offer_id, sku, in_stock, in_reserve; only the ids are taken, at any depth
  parseStockWebhook(body: unknown): IStockSignal {
    const skus = new Set<string>();
    const offerIds = new Set<string>();
    const walk = (value: unknown, depth: number) => {
      if (depth > MAX_DEPTH || skus.size + offerIds.size >= MAX_SIGNALS) {
        return;
      }
      if (Array.isArray(value)) {
        value.forEach(item => walk(item, depth + 1));
        return;
      }
      if (!value || typeof value !== 'object') return;
      for (const [key, item] of Object.entries(value)) {
        if (key === 'sku' && typeof item === 'string' && item.length <= 64) {
          skus.add(item.trim());
        } else if (
          key === 'offer_id' &&
          (typeof item === 'number' || typeof item === 'string') &&
          /^\d{1,18}$/.test(String(item))
        ) {
          offerIds.add(String(item));
        } else {
          walk(item, depth + 1);
        }
      }
    };
    walk(body, 0);
    skus.delete('');
    return { skus: [...skus], offerIds: [...offerIds] };
  }

  private async toCard({
    name,
    description,
    pictures,
    categoryExternalId,
    collection,
    channels,
  }: IProductPushCard) {
    //COMMENT one after the other: the first call fills the field cache for the second
    const collectionField = await this.fieldValue(
      this.collectionField,
      'KEYCRM_COLLECTION_FIELD',
      collection,
    );
    //COMMENT no channel: an empty value clears what the field had
    const channelsField = await this.fieldValue(
      this.channelsField,
      'KEYCRM_CHANNELS_FIELD',
      channels,
    );
    const fields = [collectionField, channelsField].filter(
      field => field !== null,
    );
    return {
      name,
      description,
      pictures: pictures.slice(0, MAX_PICTURES),
      ...(categoryExternalId && { category_id: Number(categoryExternalId) }),
      ...(fields.length > 0 && { custom_fields: fields }),
    };
  }

  /** Option texts of the channels field when it is a "select"; null without one (nothing to check). */
  async listChannelOptions(): Promise<string[] | null> {
    if (!this.channelsField) return null;
    const field = (await this.productFields()).find(
      f => f.uuid === this.channelsField,
    );
    return field?.type === 'select'
      ? (field.options ?? []).map(o => o.value)
      : null;
  }

  //COMMENT a "select" field keeps only its own options (KeyCRM silently drops an unknown value, checked
  //COMMENT 2026-11-26): send the options' exact texts and log the missing ones. A text field gets the
  //COMMENT values joined by ", "; a multiple select a list of option texts
  private async fieldValue(
    uuid: string | undefined,
    envName: string,
    value: string | string[] | null,
  ): Promise<{ uuid: string; value: string | string[] } | null> {
    if (!uuid || value === null) return null;
    const field = (await this.productFields()).find(f => f.uuid === uuid);
    if (!field) {
      this.logger.warn(`KeyCRM has no product field ${uuid} (${envName})`);
      return null;
    }
    const values = Array.isArray(value) ? value : [value];
    if (field.type !== 'select') {
      return { uuid: field.uuid, value: values.join(', ') };
    }
    const options = values.flatMap(text => {
      const option = field.options?.find(
        o => normalized(o.value) === normalized(text),
      );
      if (!option && text !== '') {
        this.logger.warn(
          `KeyCRM field ${field.uuid} has no option "${text}": add it in KeyCRM`,
        );
      }
      return option ? [option.value] : [];
    });
    if (field.is_multiple) {
      return { uuid: field.uuid, value: options };
    }
    if (values.length > 1) {
      this.logger.warn(
        `KeyCRM field ${field.uuid} (${envName}) takes one option: make it a multiple select`,
      );
      return null;
    }
    return options[0] ? { uuid: field.uuid, value: options[0] } : null;
  }

  private async productFields(): Promise<KeyCrmField[]> {
    if (this.fields && Date.now() - this.fields.at < FIELDS_TTL_MS) {
      return this.fields.list;
    }
    const list = await this.request<KeyCrmField[] | { data: KeyCrmField[] }>(
      '/custom-fields?filter[model]=crm_product&include=options',
    );
    this.fields = {
      at: Date.now(),
      list: Array.isArray(list) ? list : list.data,
    };
    return this.fields.list;
  }

  //COMMENT one request at a time, `MIN_GAP_MS` apart, across every caller of this process
  private request<T>(
    path: string,
    options: { method?: Method; body?: object } = {},
  ): Promise<T> {
    const run = this.queue.then(async () => {
      const wait = this.nextAt - Date.now();
      if (wait > 0) await sleep(wait);
      try {
        return await this.send<T>(path, options);
      } finally {
        this.nextAt = Math.max(this.nextAt, Date.now() + MIN_GAP_MS);
      }
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async send<T>(
    path: string,
    { method = 'GET', body }: { method?: Method; body?: object },
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      this.logger.warn(`KeyCRM unreachable: ${String(error)}`);
      throw new CommerceProviderError('KeyCRM is unreachable');
    });
    if (!response.ok) {
      if (response.status === 429) {
        this.nextAt = Date.now() + RATE_LIMIT_PAUSE_MS;
      }
      //COMMENT 401: wrong key; 429: the per-minute limit; the body may echo request data, so it is not logged
      this.logger.warn(
        `KeyCRM ${method} ${path.split('?')[0]} answered ${response.status}`,
      );
      const reason = await this.readErrors(response);
      throw new CommerceProviderError(
        `KeyCRM answered ${response.status}${reason ? `: ${reason}` : ''}`,
      );
    }
    const data = (await response.json()) as T;
    //COMMENT a batch may answer 201 with errors for some items (a taken SKU, checked 2026-11-26)
    const errors = (data as { errors?: unknown } | null)?.errors;
    if (Array.isArray(errors) && errors.length > 0) {
      const messages = new Set(
        errors.flatMap(item => {
          const message = (item as { message?: unknown } | null)?.message;
          return typeof message === 'string' ? [message] : [];
        }),
      );
      throw new CommerceProviderError(
        `KeyCRM refused part of the request: ${[...messages].join(' ').slice(0, 300)}`,
      );
    }
    return data;
  }

  //COMMENT only the API's own messages ("The sku has already been taken."), never the echoed request
  private async readErrors(response: Response): Promise<string> {
    if (response.status !== 400 && response.status !== 422) return '';
    try {
      const body = (await response.json()) as {
        message?: unknown;
        errors?: unknown;
      };
      const messages = new Set<string>();
      const add = (value: unknown) => {
        if (typeof value === 'string') messages.add(value);
      };
      add(body.message);
      if (Array.isArray(body.errors)) {
        for (const item of body.errors as unknown[]) {
          add((item as { message?: unknown } | null)?.message);
        }
      } else if (body.errors && typeof body.errors === 'object') {
        for (const list of Object.values(body.errors)) {
          if (Array.isArray(list)) (list as unknown[]).forEach(add);
        }
      }
      return [...messages].join(' ').slice(0, 300);
    } catch {
      return '';
    }
  }
}

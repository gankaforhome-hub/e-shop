import { Logger } from '@nestjs/common';
import {
  CommerceProviderError,
  type ICommerceProvider,
  type IExternalCategory,
} from '../commerce-provider.interface';

const PAGE_SIZE = 50; // the API maximum
//COMMENT a guard against a broken next_page_url loop: 200 pages × 50 = 10 000 categories
const MAX_PAGES = 200;
const REQUEST_TIMEOUT_MS = 15_000;

type KeyCrmCategory = { id: number; name: string; parent_id: number | null };

type KeyCrmPage<T> = {
  data: T[];
  next_page_url?: string | null;
};

/**
 * KeyCRM OpenAPI (https://docs.keycrm.app). The format of KeyCRM stays in this file. The API
 * allows 60 requests a minute per key; the category list is a few requests.
 */
export class KeyCrmProvider implements ICommerceProvider {
  readonly name = 'keycrm';
  private readonly logger = new Logger(KeyCrmProvider.name);

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
  ) {}

  async listCategories(): Promise<IExternalCategory[]> {
    const categories: IExternalCategory[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const { data, next_page_url } = await this.get<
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

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      this.logger.warn(`KeyCRM unreachable: ${String(error)}`);
      throw new CommerceProviderError('KeyCRM is unreachable');
    });
    if (!response.ok) {
      //COMMENT 401: wrong key; 429: the per-minute limit; the body may echo request data, so it is not logged
      this.logger.warn(`KeyCRM ${path} answered ${response.status}`);
      throw new CommerceProviderError(`KeyCRM answered ${response.status}`);
    }
    return (await response.json()) as T;
  }
}

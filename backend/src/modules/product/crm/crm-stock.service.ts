import {
  type ICommerceProvider,
  type IStockSignal,
} from '@modules/commerce/commerce-provider.interface';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import { Injectable, Logger } from '@nestjs/common';
import { CrmPushRepository } from './crm-push.repository';

//COMMENT a guard against a broken next page loop: 1000 pages × 50 = 50 000 offers
const MAX_PAGES = 1_000;
//COMMENT the run log keeps the first issues only
const MAX_ISSUES = 100;

export type ReconcileResult = {
  checked: number;
  changed: number;
  repriced: number;
  errors: { sku: string; issue: 'unknown' | 'archived' | 'missing' }[];
};

/**
 * Stock follows the CRM (commerce-integration.md §6); the site never writes stock to the CRM.
 * A webhook only names offers: `signal` queues them, `refresh` reads their stock in one batch,
 * `reconcile` walks every CRM offer at night (missed webhooks, prices changed in the CRM).
 */
@Injectable()
export class CrmStockService {
  private readonly logger = new Logger(CrmStockService.name);

  constructor(
    private readonly repository: CrmPushRepository,
    private readonly revalidation: RevalidationService,
  ) {}

  /** Webhook → stock jobs. Database work only, so the webhook answers fast. */
  async signal(provider: ICommerceProvider, { skus, offerIds }: IStockSignal) {
    const { ids, unknownSkus } = await this.repository.findSignalled(
      provider.name,
      skus,
      offerIds,
    );
    if (unknownSkus.length > 0) {
      // A product made in the CRM past the CMS (§7): it has to be created in the CMS with this SKU
      this.logger.warn(
        `Stock webhook names SKUs the CMS doesn't have: ${unknownSkus.slice(0, 20).join(', ')}`,
      );
    }
    await this.repository.armStockRefresh(provider.name, ids);
    return { queued: ids.length, unknown: unknownSkus.length };
  }

  /** One batch read of the CRM stock for these variants; changed rows revalidate the storefront. */
  async refresh(provider: ICommerceProvider, variantIds: string[]) {
    const variants = await this.repository.findStockVariants(variantIds);
    if (variants.length === 0) return;
    const stocks = new Map(
      (await provider.getStocks(variants.map(v => v.sku))).map(s => [s.sku, s]),
    );
    const slugs = new Set<string>();
    const unchanged: string[] = [];
    for (const variant of variants) {
      const stock = stocks.get(variant.sku);
      // Not in the CRM (yet): the copy stays as it is
      if (!stock) continue;
      if (
        stock.quantity !== variant.stock ||
        stock.reserve !== variant.crmReserved
      ) {
        await this.repository.setStock(
          variant.id,
          stock.quantity,
          stock.reserve,
        );
        slugs.add(variant.product.slug);
      } else {
        unchanged.push(variant.id);
      }
    }
    await this.repository.markStockChecked(unchanged);
    this.notify(slugs);
  }

  /**
   * Every CRM offer against the catalog: stock rows that differ are fixed, a CRM price that
   * differs from the CMS one is sent back, unknown / archived / missing offers go to the run log.
   * Missing (deleted in the CRM) offers are unlinked, their stock becomes 0 and their product's
   * push turns GONE (`markGone`).
   */
  async reconcile(
    provider: ICommerceProvider,
    runId: string,
  ): Promise<ReconcileResult> {
    const variants = await this.repository.findAllForReconcile(provider.name);
    const bySku = new Map(variants.map(v => [v.sku, v]));
    const seen = new Set<string>();
    const slugs = new Set<string>();
    const reprice: { refId: string; productId: string }[] = [];
    const result: ReconcileResult = {
      checked: 0,
      changed: 0,
      repriced: 0,
      errors: [],
    };
    const issue = (
      sku: string,
      kind: ReconcileResult['errors'][number]['issue'],
    ) => {
      if (result.errors.length < MAX_ISSUES)
        result.errors.push({ sku, issue: kind });
    };

    try {
      let page: number | null = 1;
      for (let read = 0; page !== null && read < MAX_PAGES; read++) {
        const { items, next } = await provider.listOffers(page);
        page = next;
        for (const offer of items) {
          result.checked++;
          const variant = bySku.get(offer.sku);
          if (!variant) {
            issue(offer.sku, 'unknown');
            continue;
          }
          seen.add(offer.sku);
          if (offer.archived && variant.refId) issue(offer.sku, 'archived');
          if (
            offer.quantity !== variant.stock ||
            offer.reserve !== variant.crmReserved
          ) {
            await this.repository.setStock(
              variant.id,
              offer.quantity,
              offer.reserve,
            );
            result.changed++;
            slugs.add(variant.product.slug);
          }
          // Only what the push sends: active, linked variants
          if (
            variant.refId &&
            variant.isActive &&
            !offer.archived &&
            offer.price !== variant.price
          ) {
            reprice.push({
              refId: variant.refId,
              productId: variant.productId,
            });
          }
        }
      }
      const gone = variants.filter(v => v.refId && !seen.has(v.sku));
      for (const variant of gone) issue(variant.sku, 'missing');
      // Only a list read to its end proves an offer is gone
      if (page === null && gone.length > 0) {
        await this.repository.markGone(provider.name, gone);
        for (const variant of gone) slugs.add(variant.product.slug);
      }
      if (reprice.length > 0) {
        await this.repository.repriceInCrm(
          provider.name,
          reprice.map(r => r.refId),
          reprice.map(r => r.productId),
        );
        result.repriced = reprice.length;
      }
    } finally {
      await this.repository.finishRun(runId, result);
      this.notify(slugs);
    }
    return result;
  }

  private notify(slugs: Set<string>) {
    if (slugs.size === 0) return;
    this.revalidation.notify([
      storefrontTags.products,
      ...[...slugs].map(slug => storefrontTags.product(slug)),
    ]);
  }
}

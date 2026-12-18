import {
  CommerceProviderError,
  type ICommerceProvider,
  type IExternalOfferRef,
  type IOfferPush,
  type IProductPushCard,
} from '@modules/commerce/commerce-provider.interface';
import { AdminCategoryService } from '@modules/category/admin-category.service';
import { MediaService } from '@modules/media/media.service';
import { Injectable, Logger } from '@nestjs/common';
import { E_ProductStatus } from '@prisma/client';
import { createHash } from 'node:crypto';
import { type CrmProduct, CrmPushRepository } from './crm-push.repository';

type CrmVariant = CrmProduct['variants'][number];
type CrmRefs = Awaited<ReturnType<CrmPushRepository['findRefs']>>;

/** One product of a batch: its data, its CRM links (filled as the run goes) and the card to send. */
type Plan = {
  product: CrmProduct;
  refs: CrmRefs;
  card: IProductPushCard;
  cardHash: string;
};

//COMMENT unit codes of `ATTRIBUTE_UNITS` as people read them in KeyCRM (properties are for people only)
const UNIT_LABELS: Record<string, string> = {
  cm: 'см',
  mm: 'мм',
  ml: 'мл',
  l: 'л',
  g: 'г',
  h: 'год',
  pcs: 'шт',
  persons: 'осіб',
};

const hashOf = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

const priceHash = (price: number) => hashOf({ price });

/**
 * Push of products to the CRM (commerce-integration.md §4, §5), several at once: link the SKUs the
 * CRM already has, create the card (once), send a changed card, add the new variants as offers, send
 * changed prices, lock the SKUs the CRM has. Every step stores its result at once, so a failed run starts
 * where it stopped and never creates a card or an offer twice.
 */
@Injectable()
export class CrmPushService {
  private readonly logger = new Logger(CrmPushService.name);

  constructor(
    private readonly repository: CrmPushRepository,
    private readonly mediaService: MediaService,
    private readonly categories: AdminCategoryService,
  ) {}

  /**
   * Pushes several products with as few CRM requests as the API allows: one SKU lookup for all of
   * them, per product only what a single card needs (create or update the card, add its new
   * offers), one read-back of the new offer ids and one price update for all. A product whose own
   * step fails is reported in the result and the others go on; a failed shared request throws
   * (every job of the batch retries).
   */
  async pushProducts(
    provider: ICommerceProvider,
    productIds: string[],
  ): Promise<Map<string, unknown>> {
    const failures = new Map<string, unknown>();
    const plans: Plan[] = [];
    for (const id of productIds) {
      try {
        const plan = await this.prepare(provider, id);
        if (plan) plans.push(plan);
      } catch (error) {
        failures.set(id, error);
      }
    }
    const name = provider.name;
    const alive = () => plans.filter(p => !failures.has(p.product.id));

    // 1. SKUs the CRM already has (entered there before, or a run that stopped after creating them)
    const unlinked = plans.flatMap(p =>
      p.product.variants.filter(v => !p.refs.variants.has(v.id)),
    );
    const found =
      unlinked.length > 0
        ? await provider.findOffersBySku(unlinked.map(v => v.sku))
        : [];
    for (const plan of plans) {
      await this.linkFound(name, plan, found);
    }

    // 2–3. Per product: the card (created once, sent again only when it changed), new offers
    const created: { plan: Plan; variant: CrmVariant }[] = [];
    for (const plan of alive()) {
      try {
        created.push(
          ...(await this.pushCard(provider, plan)).map(variant => ({
            plan,
            variant,
          })),
        );
      } catch (error) {
        failures.set(plan.product.id, error);
      }
    }

    // The ids of the new offers, one read for all (a product left out finds them on its next run)
    if (created.length > 0) {
      const listed = await provider.findOffersBySku(
        created.map(c => c.variant.sku),
      );
      for (const { plan, variant } of created) {
        const offer = listed.find(o => o.sku === variant.sku);
        if (!offer) {
          failures.set(
            plan.product.id,
            new CommerceProviderError(
              `The CRM did not list the new offer ${variant.sku}`,
            ),
          );
          continue;
        }
        plan.refs.variants.set(
          variant.id,
          await this.repository.saveRef(
            name,
            'variant',
            variant.id,
            offer.externalId,
            priceHash(variant.price),
          ),
        );
      }
    }

    // 4. Changed prices of every product, one batch
    const changed = alive().flatMap(p =>
      p.product.variants
        .filter(v => p.refs.variants.has(v.id))
        .filter(
          v => p.refs.variants.get(v.id)?.pushedHash !== priceHash(v.price),
        )
        .map(variant => ({ variant, ref: p.refs.variants.get(variant.id) })),
    );
    if (changed.length > 0) {
      await provider.updatePrices(
        changed.map(({ variant }) => ({
          sku: variant.sku,
          price: variant.price,
        })),
      );
      for (const { variant, ref } of changed) {
        if (ref) {
          await this.repository.setHashes([ref.id], priceHash(variant.price));
        }
      }
    }

    for (const plan of alive()) {
      await this.repository.lockVariants(plan.product.variants.map(v => v.id));
    }
    return failures;
  }

  /** The product as it is now and its CRM links; null when there is nothing to send. */
  private async prepare(
    provider: ICommerceProvider,
    productId: string,
  ): Promise<Plan | null> {
    let product = await this.repository.findProduct(productId);
    // Deleted, archived or nothing to sell since it was armed: nothing to send
    if (
      !product ||
      product.status === E_ProductStatus.ARCHIVED ||
      product.variants.length === 0
    ) {
      return null;
    }
    if (!product.category.externalCategory) {
      // The card goes without a category rather than not at all; the next push sends it
      const linked = await this.categories
        .ensureCrmLink(product.categoryId)
        .then(() => true)
        .catch((error: unknown) => {
          this.logger.warn(
            `Category of product ${product?.id} not linked in the CRM: ${String(error)}`,
          );
          return false;
        });
      if (linked)
        product = (await this.repository.findProduct(productId)) ?? product;
    }
    const refs = await this.repository.findRefs(
      provider.name,
      product.id,
      product.variants.map(v => v.id),
    );
    const card = this.toCard(product, provider.name);
    return { product, refs, card, cardHash: hashOf(card) };
  }

  /** Stores the links of the SKUs the CRM already has. No price hash: the CMS price is sent later and wins. */
  private async linkFound(
    name: string,
    plan: Plan,
    found: IExternalOfferRef[],
  ) {
    const { product, refs } = plan;
    for (const offer of found) {
      const variant = product.variants.find(
        v => v.sku === offer.sku && !refs.variants.has(v.id),
      );
      if (!variant) continue;
      refs.variants.set(
        variant.id,
        await this.repository.saveRef(
          name,
          'variant',
          variant.id,
          offer.externalId,
          null,
        ),
      );
      if (!refs.product) {
        refs.product = await this.repository.saveRef(
          name,
          'product',
          product.id,
          offer.productExternalId,
          null,
        );
      } else if (refs.product.externalId !== offer.productExternalId) {
        this.logger.warn(
          `SKU ${offer.sku} of product ${product.id} sits on another CRM product (${offer.productExternalId})`,
        );
      }
    }
  }

  /** Creates or updates the card and adds the new variants as offers; returns the variants added. */
  private async pushCard(
    provider: ICommerceProvider,
    plan: Plan,
  ): Promise<CrmVariant[]> {
    const { product, refs, card, cardHash } = plan;
    if (!refs.product) {
      const { externalId } = await provider.createProduct(card);
      refs.product = await this.repository.saveRef(
        provider.name,
        'product',
        product.id,
        externalId,
        cardHash,
      );
    } else if (refs.product.pushedHash !== cardHash) {
      await provider.updateProduct(refs.product.externalId, card);
      await this.repository.setHashes([refs.product.id], cardHash);
    }
    // SKU and properties are final in the CRM, so only new variants go
    const toCreate = product.variants.filter(v => !refs.variants.has(v.id));
    if (toCreate.length > 0) {
      await provider.addOffers(
        refs.product.externalId,
        toCreate.map(v => this.toOffer(v)),
      );
    }
    return toCreate;
  }

  private toCard(product: CrmProduct, provider: string): IProductPushCard {
    const texts = product.translations[0];
    const link = product.category.externalCategory;
    return {
      name: texts?.title ?? product.slug,
      description: texts?.description ?? '',
      pictures: product.media.map(
        m => this.mediaService.toPublicResponse(m.media, '').src,
      ),
      categoryExternalId:
        link && link.provider === provider ? link.externalId : null,
      collection: product.collection.translations[0]?.title ?? null,
      channels: product.salesChannels.map(c => c.channel.name),
    };
  }

  private toOffer(variant: CrmVariant): IOfferPush {
    const properties = variant.attributeValues
      .toSorted((a, b) => a.attribute.sortOrder - b.attribute.sortOrder)
      .map(row => ({
        name: row.attribute.translations[0]?.name ?? row.attributeKey,
        value: this.propertyValue(row),
      }))
      .filter(property => property.value !== '');
    const image = variant.media[0]?.media;
    return {
      sku: variant.sku,
      price: variant.price,
      properties,
      ...(image && {
        imageUrl: this.mediaService.toPublicResponse(image, '').src,
      }),
    };
  }

  private propertyValue(row: CrmVariant['attributeValues'][number]): string {
    if (row.value) {
      return row.value.translations[0]?.label ?? row.value.valueKey;
    }
    if (row.numberValue !== null) {
      const unit = row.attribute.unit ? UNIT_LABELS[row.attribute.unit] : '';
      return `${Number(row.numberValue)}${unit ? ` ${unit}` : ''}`;
    }
    if (row.boolValue !== null) {
      return row.boolValue ? 'так' : 'ні';
    }
    return '';
  }
}

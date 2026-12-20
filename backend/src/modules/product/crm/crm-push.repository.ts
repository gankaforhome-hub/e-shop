import { PrismaService } from '@database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { E_Locale, Prisma } from '@prisma/client';
import { type IAuditEntry } from '@modules/staff/repository/staff.repository';
import {
  armProductPush,
  type JobType,
  PRODUCT_PUSH,
  STOCK_REFRESH,
} from './crm-push.writes';

export type RefEntity = 'product' | 'variant';

const UK = { where: { languageCode: E_Locale.uk } } as const;

const CRM_PRODUCT_INCLUDE = {
  translations: UK,
  category: {
    select: {
      externalCategory: { select: { provider: true, externalId: true } },
    },
  },
  collection: { select: { translations: UK } },
  salesChannels: {
    orderBy: [{ channel: { sortOrder: 'asc' } }, { channel: { name: 'asc' } }],
    select: { channel: { select: { name: true } } },
  },
  media: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      attributeValues: {
        include: {
          attribute: { include: { translations: UK } },
          value: { include: { translations: UK } },
        },
      },
      media: {
        orderBy: { sortOrder: 'asc' },
        take: 1,
        include: { media: true },
      },
    },
  },
} satisfies Prisma.ProductInclude;

export type CrmProduct = Prisma.ProductGetPayload<{
  include: typeof CRM_PRODUCT_INCLUDE;
}>;

export type ClaimedJob = {
  id: string;
  entityId: string;
  revision: number;
  attempts: number;
};

//COMMENT a worker that died mid-run leaves RUNNING behind: after this long another one takes it over
const STALE_LOCK_MINUTES = 10;

@Injectable()
export class CrmPushRepository {
  constructor(private readonly db: PrismaService) {}

  findProduct(id: string): Promise<CrmProduct | null> {
    return this.db.product.findUnique({
      where: { id },
      include: CRM_PRODUCT_INCLUDE,
    });
  }

  async findRefs(provider: string, productId: string, variantIds: string[]) {
    const rows = await this.db.externalRef.findMany({
      where: {
        provider,
        OR: [
          { entityType: 'product', entityId: productId },
          { entityType: 'variant', entityId: { in: variantIds } },
        ],
      },
    });
    return {
      product: rows.find(row => row.entityType === 'product') ?? null,
      variants: new Map(
        rows
          .filter(row => row.entityType === 'variant')
          .map(row => [row.entityId, row]),
      ),
    };
  }

  saveRef(
    provider: string,
    entityType: RefEntity,
    entityId: string,
    externalId: string,
    pushedHash: string | null,
  ) {
    return this.db.externalRef.upsert({
      where: {
        provider_entityType_entityId: { provider, entityType, entityId },
      },
      create: { provider, entityType, entityId, externalId, pushedHash },
      update: { externalId, pushedHash, syncedAt: new Date() },
    });
  }

  setHashes(ids: string[], pushedHash: string) {
    return this.db.externalRef.updateMany({
      where: { id: { in: ids } },
      data: { pushedHash, syncedAt: new Date() },
    });
  }

  /** From now on the SKU and the attributes of these variants are read-only (the CRM keeps them). */
  lockVariants(variantIds: string[]) {
    return this.db.productVariant.updateMany({
      where: { id: { in: variantIds }, skuLockedAt: null },
      data: { skuLockedAt: new Date() },
    });
  }

  hasProductRef(provider: string, productId: string): Promise<boolean> {
    return this.db.externalRef
      .count({
        where: { provider, entityType: 'product', entityId: productId },
      })
      .then(count => count > 0);
  }

  findJob(provider: string, productId: string) {
    return this.db.integrationJob.findUnique({
      where: {
        provider_type_entityId: {
          provider,
          type: PRODUCT_PUSH,
          entityId: productId,
        },
      },
    });
  }

  findProductRef(provider: string, productId: string) {
    return this.db.externalRef.findUnique({
      where: {
        provider_entityType_entityId: {
          provider,
          entityType: 'product',
          entityId: productId,
        },
      },
    });
  }

  /** "Send again" from the CMS: armed to run at once, audited. False when there is nothing to send. */
  rearm(
    provider: string,
    productId: string,
    audit: IAuditEntry,
  ): Promise<boolean> {
    return this.db.$transaction(async tx => {
      const armed = await armProductPush(tx, provider, productId, {
        delaySeconds: 0,
      });
      if (armed) await tx.auditLog.create({ data: audit });
      return armed;
    });
  }

  /**
   * "Send the whole catalog": arms at once every product the CRM doesn't have yet, plus those
   * whose last push failed (archived ones and ones without an active variant stay out, like in
   * `armProductPush`). One statement, so a large catalog fits the transaction. Returns how many.
   */
  armUnsynced(provider: string, audit: IAuditEntry): Promise<number> {
    return this.db.$transaction(async tx => {
      const armed = await tx.$executeRaw`
        INSERT INTO integration_jobs (id, provider, type, entity_id, next_run_at, updated_at)
        SELECT gen_random_uuid()::text, ${provider}, ${PRODUCT_PUSH}, p.id, now(), now()
        FROM products p
        WHERE p.status <> 'ARCHIVED'
          AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active)
          AND (NOT EXISTS (SELECT 1 FROM external_refs r
                           WHERE r.provider = ${provider} AND r.entity_type = 'product'
                             AND r.entity_id = p.id)
               OR EXISTS (SELECT 1 FROM integration_jobs j
                          WHERE j.provider = ${provider} AND j.type = ${PRODUCT_PUSH}
                            AND j.entity_id = p.id AND j.status IN ('FAILED', 'GONE')))
        ON CONFLICT (provider, type, entity_id) DO UPDATE SET
          status = CASE WHEN integration_jobs.status = 'RUNNING' THEN 'RUNNING'::integration_job_status
                        ELSE 'PENDING'::integration_job_status END,
          revision = integration_jobs.revision + 1,
          attempts = 0,
          next_run_at = EXCLUDED.next_run_at,
          last_error = NULL,
          updated_at = now()`;
      if (armed > 0) {
        await tx.auditLog.create({
          data: { ...audit, meta: { count: armed } },
        });
      }
      return armed;
    });
  }

  /** Takes the next due job (or a stale one) for this worker; `SKIP LOCKED` keeps workers apart. */
  async claim(
    provider: string,
    type: JobType,
    limit = 1,
  ): Promise<ClaimedJob[]> {
    return this.db.$queryRaw<ClaimedJob[]>`
      UPDATE integration_jobs SET status = 'RUNNING', locked_at = now(),
        attempts = attempts + 1, updated_at = now()
      WHERE id IN (
        SELECT id FROM integration_jobs
        WHERE provider = ${provider} AND type = ${type}
          AND ((status = 'PENDING' AND next_run_at <= now())
            OR (status = 'RUNNING'
              AND locked_at < now() - make_interval(mins => ${STALE_LOCK_MINUTES})))
        ORDER BY next_run_at
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED)
      RETURNING id, entity_id AS "entityId", revision, attempts`;
  }

  // ---- stock (commerce-integration.md §6)

  /** Variants a stock webhook names: by SKU, or by the CRM offer id of a linked variant. */
  async findSignalled(
    provider: string,
    skus: string[],
    offerIds: string[],
  ): Promise<{ ids: string[]; unknownSkus: string[] }> {
    const [bySku, byRef] = await Promise.all([
      skus.length
        ? this.db.productVariant.findMany({
            where: { sku: { in: skus } },
            select: { id: true, sku: true },
          })
        : [],
      offerIds.length
        ? this.db.externalRef.findMany({
            where: {
              provider,
              entityType: 'variant',
              externalId: { in: offerIds },
            },
            select: { entityId: true },
          })
        : [],
    ]);
    const known = new Set(bySku.map(v => v.sku));
    return {
      ids: [
        ...new Set([...bySku.map(v => v.id), ...byRef.map(r => r.entityId)]),
      ],
      unknownSkus: skus.filter(sku => !known.has(sku)),
    };
  }

  /** One stock refresh job per variant, due at once (a burst of webhooks is one batch read). */
  async armStockRefresh(provider: string, variantIds: string[]): Promise<void> {
    if (variantIds.length === 0) return;
    await this.db.$executeRaw`
      INSERT INTO integration_jobs (id, provider, type, entity_id, updated_at)
      SELECT gen_random_uuid()::text, ${provider}, ${STOCK_REFRESH}, entity_id, now()
      FROM unnest(${variantIds}::text[]) AS entity_id
      ON CONFLICT (provider, type, entity_id) DO UPDATE SET
        status = CASE WHEN integration_jobs.status = 'RUNNING' THEN 'RUNNING'::integration_job_status
                      ELSE 'PENDING'::integration_job_status END,
        revision = integration_jobs.revision + 1,
        attempts = 0,
        next_run_at = now(),
        last_error = NULL,
        updated_at = now()`;
  }

  findStockVariants(ids: string[]) {
    return this.db.productVariant.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        sku: true,
        stock: true,
        crmReserved: true,
        product: { select: { slug: true } },
      },
    });
  }

  /** Every variant, for the nightly reconciliation: the CRM list is compared against it. */
  async findAllForReconcile(provider: string) {
    const [variants, refs] = await Promise.all([
      this.db.productVariant.findMany({
        select: {
          id: true,
          sku: true,
          price: true,
          stock: true,
          crmReserved: true,
          isActive: true,
          productId: true,
          product: { select: { slug: true } },
        },
      }),
      this.db.externalRef.findMany({
        where: { provider, entityType: 'variant' },
        select: { id: true, entityId: true },
      }),
    ]);
    const refByVariant = new Map(refs.map(r => [r.entityId, r.id]));
    return variants.map(v => ({ ...v, refId: refByVariant.get(v.id) ?? null }));
  }

  setStock(id: string, stock: number, crmReserved: number) {
    return this.db.productVariant.update({
      where: { id },
      data: { stock, crmReserved, stockSyncedAt: new Date() },
    });
  }

  markStockChecked(ids: string[]) {
    return this.db.productVariant.updateMany({
      where: { id: { in: ids } },
      data: { stockSyncedAt: new Date() },
    });
  }

  /**
   * The CRM price differs from the CMS one: forget what was sent, so the next push of the product
   * sends the CMS price again (commerce-integration.md §6.3).
   */
  async repriceInCrm(provider: string, refIds: string[], productIds: string[]) {
    await this.db.$transaction(async tx => {
      await tx.externalRef.updateMany({
        where: { id: { in: refIds } },
        data: { pushedHash: null },
      });
      for (const productId of new Set(productIds)) {
        await armProductPush(tx, provider, productId, { delaySeconds: 0 });
      }
    });
  }

  /**
   * Linked offers deleted in the CRM: their links go (a product link too once none of its offers
   * is left), their CRM stock becomes 0, and the push of a product that lost an active variant
   * turns GONE with the SKUs as its error. A push queued or running meanwhile keeps its state: it
   * creates the offers again anyway. A save or "Send again" re-arms a GONE job.
   */
  async markGone(
    provider: string,
    gone: { id: string; sku: string; productId: string; isActive: boolean }[],
  ) {
    if (gone.length === 0) return;
    const variantIds = gone.map(v => v.id);
    const productIds = [...new Set(gone.map(v => v.productId))];
    const goneSkus = new Map<string, string[]>();
    for (const v of gone.filter(v => v.isActive)) {
      goneSkus.set(v.productId, [...(goneSkus.get(v.productId) ?? []), v.sku]);
    }
    await this.db.$transaction(async tx => {
      await tx.externalRef.deleteMany({
        where: {
          provider,
          entityType: 'variant',
          entityId: { in: variantIds },
        },
      });
      await tx.$executeRaw`
        DELETE FROM external_refs r
        WHERE r.provider = ${provider} AND r.entity_type = 'product'
          AND r.entity_id = ANY(${productIds}::text[])
          AND NOT EXISTS (
            SELECT 1 FROM external_refs v
            JOIN product_variants pv ON pv.id = v.entity_id
            WHERE v.provider = ${provider} AND v.entity_type = 'variant'
              AND pv.product_id = r.entity_id)`;
      await tx.productVariant.updateMany({
        where: { id: { in: variantIds } },
        data: { stock: 0, crmReserved: 0, stockSyncedAt: new Date() },
      });
      for (const [productId, skus] of goneSkus) {
        await tx.$executeRaw`
          UPDATE integration_jobs SET status = 'GONE', last_error = ${skus.join(', ').slice(0, 500)},
            locked_at = NULL, updated_at = now()
          WHERE provider = ${provider} AND type = ${PRODUCT_PUSH}
            AND entity_id = ${productId} AND status IN ('DONE', 'FAILED')`;
      }
    });
  }

  /**
   * Opens a reconciliation run unless one ran (or runs) recently; an advisory lock keeps two API
   * instances from both starting it.
   */
  startRun(provider: string, minHoursSinceLast: number) {
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`reconcile:${provider}`}))`;
      const recent = await tx.syncRun.findFirst({
        where: {
          provider,
          kind: 'reconcile',
          startedAt: {
            gte: new Date(Date.now() - minHoursSinceLast * 3_600_000),
          },
        },
        select: { id: true },
      });
      if (recent) return null;
      return tx.syncRun.create({
        data: { provider, kind: 'reconcile' },
        select: { id: true },
      });
    });
  }

  finishRun(
    id: string,
    result: {
      checked: number;
      changed: number;
      repriced: number;
      errors: { sku: string; issue: string }[];
    },
  ) {
    return this.db.syncRun.update({
      where: { id },
      data: { ...result, finishedAt: new Date() },
    });
  }

  async recordAudit(entry: IAuditEntry): Promise<void> {
    await this.db.auditLog.create({ data: entry });
  }

  findRuns(provider: string, take: number) {
    return this.db.syncRun.findMany({
      where: { provider },
      orderBy: { startedAt: 'desc' },
      take,
    });
  }

  /** Done, unless a change re-armed it meanwhile: then it runs again at once. */
  async finish({ id, revision }: ClaimedJob): Promise<void> {
    await this.db.$executeRaw`
      UPDATE integration_jobs SET
        status = CASE WHEN revision = ${revision} THEN 'DONE'::integration_job_status
                      ELSE 'PENDING'::integration_job_status END,
        attempts = CASE WHEN revision = ${revision} THEN attempts ELSE 0 END,
        done_at = CASE WHEN revision = ${revision} THEN now() ELSE done_at END,
        last_error = NULL, locked_at = NULL, updated_at = now()
      WHERE id = ${id}`;
  }

  /**
   * A failed run: retried at `retryAt`, or FAILED when `retryAt` is null. A change made meanwhile
   * re-armed it with fresh attempts, so it runs again at once.
   */
  async fail(
    { id, revision }: ClaimedJob,
    error: string,
    retryAt: Date | null,
  ): Promise<void> {
    await this.db.$executeRaw`
      UPDATE integration_jobs SET
        status = CASE WHEN revision <> ${revision} THEN 'PENDING'::integration_job_status
                      WHEN ${retryAt}::timestamptz IS NULL THEN 'FAILED'::integration_job_status
                      ELSE 'PENDING'::integration_job_status END,
        next_run_at = CASE WHEN revision <> ${revision} THEN now()
                           ELSE COALESCE(${retryAt}::timestamptz, next_run_at) END,
        attempts = CASE WHEN revision <> ${revision} THEN 0 ELSE attempts END,
        last_error = ${error.slice(0, 500)}, locked_at = NULL, updated_at = now()
      WHERE id = ${id}`;
  }
}

import { E_ProductStatus, Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

export const PRODUCT_PUSH = 'product.push';
/** Read the stock of one variant from the CRM again (a webhook named it). */
export const STOCK_REFRESH = 'stock.refresh';
export type JobType = typeof PRODUCT_PUSH | typeof STOCK_REFRESH;

//COMMENT a short wait coalesces a burst of saves into one push
const DEBOUNCE_SECONDS = 5;

/**
 * Re-arms the CRM push of a product inside the transaction of its change (outbox,
 * commerce-integration.md §5): the save and the job commit together, the CRM is called later by
 * `CrmPushWorker`. One row per product: a running job stays RUNNING and its new `revision` sends
 * it again once the run ends. Archived products and products without an active variant have
 * nothing to sell, so nothing is armed. Returns whether a job was armed.
 */
export async function armProductPush(
  tx: Tx,
  provider: string,
  productId: string,
  { delaySeconds = DEBOUNCE_SECONDS }: { delaySeconds?: number } = {},
): Promise<boolean> {
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: {
      status: true,
      _count: { select: { variants: { where: { isActive: true } } } },
    },
  });
  if (
    !product ||
    product.status === E_ProductStatus.ARCHIVED ||
    product._count.variants === 0
  ) {
    return false;
  }
  await tx.$executeRaw`
    INSERT INTO integration_jobs (id, provider, type, entity_id, next_run_at, updated_at)
    VALUES (gen_random_uuid()::text, ${provider}, ${PRODUCT_PUSH}, ${productId},
            now() + make_interval(secs => ${delaySeconds}), now())
    ON CONFLICT (provider, type, entity_id) DO UPDATE SET
      status = CASE WHEN integration_jobs.status = 'RUNNING' THEN 'RUNNING'::integration_job_status
                    ELSE 'PENDING'::integration_job_status END,
      revision = integration_jobs.revision + 1,
      attempts = 0,
      next_run_at = EXCLUDED.next_run_at,
      last_error = NULL,
      updated_at = now()`;
  return true;
}

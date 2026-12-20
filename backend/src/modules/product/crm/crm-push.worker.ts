import {
  COMMERCE_PROVIDER_TOKEN,
  CommerceProviderError,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { type ClaimedJob, CrmPushRepository } from './crm-push.repository';
import { CrmPushService } from './crm-push.service';
import { PRODUCT_PUSH, STOCK_REFRESH } from './crm-push.writes';
import { CrmStockService } from './crm-stock.service';

const TICK_MS = 5_000;
//COMMENT minutes before retry N (1-based); after the last one the job is FAILED until "Send again"
const RETRY_MINUTES = [1, 5, 15, 60, 180];
//COMMENT stock jobs are cheap: one CRM read covers this many SKUs (the API page size)
const STOCK_BATCH = 50;
//COMMENT product pushes share the SKU lookup, the id read-back and the price update; a new card
//COMMENT still costs 2 requests (~8 s), so 20 stay far below the 10-minute stale lock
const PUSH_BATCH = 20;
//COMMENT the nightly reconciliation: from this Kyiv hour, at most once in this many hours
const RECONCILE_HOUR = 3;
const RECONCILE_EVERY_HOURS = 20;
//COMMENT a manual run ("Reconcile now") may follow the last one after this long
const MANUAL_RECONCILE_GAP_HOURS = 0.25;

const kyivHour = () =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Kyiv',
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(new Date()),
  );

/**
 * Runs the CRM outbox (`integration_jobs`) in this process, in priority order: stock refreshes
 * (batched), then product pushes (batched), then the nightly reconciliation. One loop, so the
 * adapter's request queue is the only pace. Off without a CRM (`COMMERCE_PROVIDER` unset).
 */
@Injectable()
export class CrmPushWorker
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(CrmPushWorker.name);
  private timer: NodeJS.Timeout | null = null;
  private running: Promise<void> | null = null;
  private reconcileRequested = false;

  constructor(
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly provider: ICommerceProvider | null,
    private readonly repository: CrmPushRepository,
    private readonly pushService: CrmPushService,
    private readonly stockService: CrmStockService,
  ) {}

  onApplicationBootstrap() {
    if (!this.provider) return;
    this.timer = setInterval(() => void this.tick(), TICK_MS);
    // Never keeps a script or a test process alive
    this.timer.unref();
  }

  async onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    await this.running;
  }

  /** "Reconcile now" (CMS): runs on the next tick, unless one ran in the last minutes. */
  requestReconcile(): boolean {
    if (!this.provider) return false;
    this.reconcileRequested = true;
    return true;
  }

  private tick(): Promise<void> {
    this.running ??= this.drain().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async drain() {
    const provider = this.provider;
    if (!provider) return;
    try {
      while (this.timer) {
        const stock = await this.repository.claim(
          provider.name,
          STOCK_REFRESH,
          STOCK_BATCH,
        );
        if (stock.length > 0) {
          await this.runStock(provider, stock);
          continue;
        }
        const pushes = await this.repository.claim(
          provider.name,
          PRODUCT_PUSH,
          PUSH_BATCH,
        );
        if (pushes.length > 0) {
          await this.runPushes(provider, pushes);
          continue;
        }
        break;
      }
      await this.maybeReconcile(provider);
    } catch (error) {
      // The database was unreachable: the next tick tries again
      this.logger.warn(`CRM queue: ${String(error)}`);
    }
  }

  private async runStock(provider: ICommerceProvider, jobs: ClaimedJob[]) {
    try {
      await this.stockService.refresh(
        provider,
        jobs.map(job => job.entityId),
      );
      for (const job of jobs) await this.repository.finish(job);
    } catch (error) {
      await this.failAll(jobs, error, 'Stock refresh');
    }
  }

  private async runPushes(provider: ICommerceProvider, jobs: ClaimedJob[]) {
    let failures: Map<string, unknown>;
    try {
      failures = await this.pushService.pushProducts(
        provider,
        jobs.map(job => job.entityId),
      );
    } catch (error) {
      await this.failAll(jobs, error, 'CRM push of products');
      return;
    }
    for (const job of jobs) {
      if (failures.has(job.entityId)) {
        await this.failAll(
          [job],
          failures.get(job.entityId),
          `CRM push of product ${job.entityId}`,
        );
      } else {
        await this.repository.finish(job);
      }
    }
  }

  private async failAll(jobs: ClaimedJob[], error: unknown, what: string) {
    const known = error instanceof CommerceProviderError;
    if (!known) {
      this.logger.error(
        `${what} failed`,
        error instanceof Error ? error.stack : String(error),
      );
    }
    for (const job of jobs) {
      const minutes = RETRY_MINUTES[job.attempts - 1];
      await this.repository.fail(
        job,
        known ? error.message : 'Internal error, see the backend log',
        minutes ? new Date(Date.now() + minutes * 60_000) : null,
      );
    }
  }

  private async maybeReconcile(provider: ICommerceProvider) {
    const manual = this.reconcileRequested;
    if (!manual && kyivHour() !== RECONCILE_HOUR) return;
    this.reconcileRequested = false;
    const run = await this.repository.startRun(
      provider.name,
      manual ? MANUAL_RECONCILE_GAP_HOURS : RECONCILE_EVERY_HOURS,
    );
    if (!run) return;
    const trigger = manual ? 'manual' : 'nightly';
    let meta: Record<string, string | number | boolean>;
    try {
      const result = await this.stockService.reconcile(provider, run.id);
      this.logger.log(
        `CRM reconciliation: ${result.checked} offers, ${result.changed} stock rows, ${result.repriced} prices sent back, ${result.errors.length} issues`,
      );
      meta = {
        trigger,
        checked: result.checked,
        changed: result.changed,
        repriced: result.repriced,
        issues: result.errors.length,
      };
    } catch (error) {
      this.logger.warn(`CRM reconciliation stopped: ${String(error)}`);
      meta = { trigger, failed: true, error: String(error).slice(0, 300) };
    }
    // A system run: no actor (the manual request is logged as crm.reconcile_request)
    await this.repository.recordAudit({
      action: 'crm.reconcile',
      targetId: run.id,
      meta,
    });
  }
}

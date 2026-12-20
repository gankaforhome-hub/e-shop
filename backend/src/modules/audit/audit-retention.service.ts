import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { AuditRepository } from './audit.repository';

//COMMENT audit-log-design.md §4: a year of history, purged hourly (idempotent across instances)
const RETENTION_DAYS = 365;
const PURGE_EVERY_MS = 3_600_000;

@Injectable()
export class AuditRetentionService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(AuditRetentionService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly repository: AuditRepository) {}

  onApplicationBootstrap() {
    void this.purge();
    this.timer = setInterval(() => void this.purge(), PURGE_EVERY_MS);
    // Never keeps a script or a test process alive
    this.timer.unref();
  }

  onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async purge() {
    try {
      const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000);
      const count = await this.repository.purgeOlderThan(cutoff);
      if (count > 0) this.logger.log(`Audit log: ${count} old entries purged`);
    } catch (error) {
      // The database was unreachable: the next hour tries again
      this.logger.warn(`Audit log purge: ${String(error)}`);
    }
  }
}

import { PrismaService } from '@database/prisma/prisma.service';
import { type IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditListQueryDto } from './audit.dto';

const DAY_MS = 86_400_000;

/** Reads the audit log (root only) and purges it by age; nothing else writes or deletes here. */
@Injectable()
export class AuditRepository {
  constructor(private readonly db: PrismaService) {}

  async findPage({
    actorId,
    group,
    targetId,
    from,
    to,
    page,
    pageSize,
  }: AuditListQueryDto) {
    const where: Prisma.AuditLogWhereInput = {
      ...(actorId && { actorId }),
      ...(group && { action: { startsWith: `${group}.` } }),
      ...(targetId && { targetId }),
      ...((from || to) && {
        createdAt: {
          ...(from && { gte: new Date(from) }),
          // `to` includes that whole day
          ...(to && { lt: new Date(new Date(to).getTime() + DAY_MS) }),
        },
      }),
    };
    const [rows, total] = await this.db.$transaction([
      this.db.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.auditLog.count({ where }),
    ]);
    return { rows, total };
  }

  findActors(ids: string[]) {
    return this.db.staffUser.findMany({
      where: { id: { in: ids } },
      select: { id: true, email: true, name: true, role: true },
    });
  }

  async record(entry: IAuditEntry): Promise<void> {
    await this.db.auditLog.create({ data: entry });
  }

  //COMMENT the append-only trigger allows DELETE only in a transaction that set app.audit_purge
  async purgeOlderThan(cutoff: Date): Promise<number> {
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT set_config('app.audit_purge', 'on', true)`;
      const { count } = await tx.auditLog.deleteMany({
        where: { createdAt: { lt: cutoff } },
      });
      return count;
    });
  }
}

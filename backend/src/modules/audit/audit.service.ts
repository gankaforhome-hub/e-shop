import { Injectable } from '@nestjs/common';
import { AuditListQueryDto } from './audit.dto';
import { AuditRepository } from './audit.repository';
import { AuditEntryResponse, AuditPage } from './audit.response';

@Injectable()
export class AuditService {
  constructor(private readonly repository: AuditRepository) {}

  //COMMENT opening the log or changing its filters (page 1) is itself audited; paging is not
  async list(
    query: AuditListQueryDto,
    actorId: string,
    ip?: string,
  ): Promise<AuditPage> {
    const { rows, total } = await this.repository.findPage(query);
    const actorIds = [
      ...new Set(rows.flatMap(row => (row.actorId ? [row.actorId] : []))),
    ];
    const actors = new Map(
      (await this.repository.findActors(actorIds)).map(actor => [
        actor.id,
        actor,
      ]),
    );

    if (query.page === 1) {
      const { actorId: actor, group, targetId, from, to } = query;
      await this.repository.record({
        actorId,
        action: 'audit.viewed',
        ip,
        meta: { actorId: actor, group, targetId, from, to },
      });
    }

    return {
      items: rows.map((row): AuditEntryResponse => ({
        id: row.id,
        createdAt: row.createdAt,
        action: row.action,
        actorId: row.actorId,
        actor: (row.actorId && actors.get(row.actorId)) || null,
        targetId: row.targetId,
        ip: row.ip,
        meta: row.meta,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
}

import { PrismaService } from '@database/prisma/prisma.service';
import { IAuditEntry } from '@modules/staff/repository/staff.repository';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const ADMIN_CHANNEL_INCLUDE = {
  _count: { select: { products: true } },
} satisfies Prisma.SalesChannelInclude;

export type AdminSalesChannel = Prisma.SalesChannelGetPayload<{
  include: typeof ADMIN_CHANNEL_INCLUDE;
}>;

export type SalesChannelFields = { name: string; description: string | null };

/** The CMS order of channels, everywhere they are listed. */
export const SALES_CHANNEL_ORDER = [
  { sortOrder: 'asc' },
  { name: 'asc' },
] satisfies Prisma.SalesChannelOrderByWithRelationInput[];

@Injectable()
export class SalesChannelRepository {
  constructor(private readonly db: PrismaService) {}

  findAll(): Promise<AdminSalesChannel[]> {
    return this.db.salesChannel.findMany({
      orderBy: SALES_CHANNEL_ORDER,
      include: ADMIN_CHANNEL_INCLUDE,
    });
  }

  findById(id: string): Promise<AdminSalesChannel | null> {
    return this.db.salesChannel.findUnique({
      where: { id },
      include: ADMIN_CHANNEL_INCLUDE,
    });
  }

  //COMMENT "Instagram" and "instagram" are the same channel
  async nameTaken(name: string, exceptId?: string): Promise<boolean> {
    const count = await this.db.salesChannel.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(exceptId && { id: { not: exceptId } }),
      },
    });
    return count > 0;
  }

  async create(
    { name, description }: SalesChannelFields,
    audit: Omit<IAuditEntry, 'targetId'>,
  ) {
    return this.db.$transaction(async tx => {
      // A new channel goes last
      const last = await tx.salesChannel.aggregate({
        _max: { sortOrder: true },
      });
      const { id } = await tx.salesChannel.create({
        data: {
          name,
          description,
          sortOrder: (last._max.sortOrder ?? 0) + 1,
        },
        select: { id: true },
      });
      await tx.auditLog.create({ data: { ...audit, targetId: id } });
      return id;
    });
  }

  async update(
    id: string,
    fields: SalesChannelFields,
    audit: IAuditEntry,
  ): Promise<void> {
    await this.db.$transaction([
      this.db.salesChannel.update({ where: { id }, data: fields }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  countAll(): Promise<number> {
    return this.db.salesChannel.count();
  }

  countByIds(ids: string[]): Promise<number> {
    return this.db.salesChannel.count({ where: { id: { in: ids } } });
  }

  // sortOrder = position in the list, 1-based
  async setOrder(ids: string[], audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      ...ids.map((id, index) =>
        this.db.salesChannel.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
      this.db.auditLog.create({ data: audit }),
    ]);
  }

  async delete(id: string, audit: IAuditEntry): Promise<void> {
    await this.db.$transaction([
      this.db.salesChannel.delete({ where: { id } }),
      this.db.auditLog.create({ data: audit }),
    ]);
  }
}

import { PrismaService } from '@database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminCustomerListQueryDto } from './admin-customer.dto';

const listSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  emailVerifiedAt: true,
  marketingEmail: true,
  locale: true,
  password: true,
  createdAt: true,
  identities: { select: { provider: true } },
  _count: { select: { favorites: true } },
} satisfies Prisma.CustomerSelect;

export type CustomerListRow = Prisma.CustomerGetPayload<{
  select: typeof listSelect;
}>;

const detailInclude = {
  identities: {
    select: { provider: true, email: true, createdAt: true, lastUsedAt: true },
  },
  addresses: {
    where: { deletedAt: null },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  },
  favorites: { orderBy: { createdAt: 'desc' } },
  consents: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.CustomerInclude;

export type CustomerDetailRow = Prisma.CustomerGetPayload<{
  include: typeof detailInclude;
}>;

const TOP_FAVORITES_LIMIT = 20;

/** Read-only access to customers for the CMS; every detail read is written to the audit log. */
@Injectable()
export class AdminCustomerRepository {
  constructor(private readonly db: PrismaService) {}

  async findPage({
    search,
    verified,
    marketing,
    google,
    page,
    pageSize,
  }: AdminCustomerListQueryDto): Promise<{
    rows: CustomerListRow[];
    total: number;
  }> {
    const digits = search?.replace(/\D/g, '');
    const where: Prisma.CustomerWhereInput = {
      anonymizedAt: null,
      ...(search && {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          ...(digits && digits.length >= 3
            ? [{ phone: { contains: digits } }]
            : []),
        ],
      }),
      ...(verified !== undefined && {
        emailVerifiedAt: verified ? { not: null } : null,
      }),
      ...(marketing !== undefined && { marketingEmail: marketing }),
      ...(google !== undefined && {
        identities: google ? { some: {} } : { none: {} },
      }),
    };

    const [rows, total] = await this.db.$transaction([
      this.db.customer.findMany({
        where,
        select: listSelect,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.customer.count({ where }),
    ]);
    return { rows, total };
  }

  findDetail(id: string): Promise<CustomerDetailRow | null> {
    return this.db.customer.findFirst({
      where: { id, anonymizedAt: null },
      include: detailInclude,
    });
  }

  //COMMENT how many customers saved each SKU; no personal data
  async topFavorites(): Promise<{ sku: string; count: number }[]> {
    const rows = await this.db.customerFavorite.groupBy({
      by: ['sku'],
      _count: { sku: true },
      orderBy: [{ _count: { sku: 'desc' } }, { sku: 'asc' }],
      take: TOP_FAVORITES_LIMIT,
    });
    return rows.map(row => ({ sku: row.sku, count: row._count.sku }));
  }

  async audit(entry: {
    actorId: string;
    action: string;
    targetId?: string;
    ip?: string;
    meta?: Prisma.InputJsonValue;
  }): Promise<void> {
    await this.db.auditLog.create({ data: entry });
  }
}

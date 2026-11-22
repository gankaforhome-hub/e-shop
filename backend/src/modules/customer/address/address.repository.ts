import { PrismaService } from '@database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CustomerAddress } from '@prisma/client';
import { type AddressColumns } from './address.mapper';

const live = (customerId: string) => ({ customerId, deletedAt: null });

/**
 * Saved addresses of one customer. Every write keeps exactly one default among the live ones:
 * the partial unique index enforces "at most one", these transactions keep "at least one".
 */
@Injectable()
export class AddressRepository {
  constructor(private readonly db: PrismaService) {}

  //COMMENT default first, then newest
  findAll(customerId: string): Promise<CustomerAddress[]> {
    return this.db.customerAddress.findMany({
      where: live(customerId),
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  findOne(customerId: string, id: string): Promise<CustomerAddress | null> {
    return this.db.customerAddress.findFirst({
      where: { ...live(customerId), id },
    });
  }

  count(customerId: string): Promise<number> {
    return this.db.customerAddress.count({ where: live(customerId) });
  }

  //COMMENT the first address becomes the default by itself
  create(
    customerId: string,
    columns: AddressColumns,
    isDefault: boolean,
  ): Promise<CustomerAddress> {
    return this.db.$transaction(async tx => {
      const hasAny =
        (await tx.customerAddress.count({ where: live(customerId) })) > 0;
      const makeDefault = isDefault || !hasAny;
      if (makeDefault) {
        await tx.customerAddress.updateMany({
          where: { ...live(customerId), isDefault: true },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.create({
        data: { ...columns, customerId, isDefault: makeDefault },
      });
    });
  }

  /**
   * `columns` replace the address (omitted: only the default changes). Unticking "default" on
   * the default address keeps it: one address must stay the default.
   */
  update(
    current: CustomerAddress,
    columns: Partial<AddressColumns>,
    isDefault: boolean,
  ): Promise<CustomerAddress> {
    return this.db.$transaction(async tx => {
      if (isDefault && !current.isDefault) {
        await tx.customerAddress.updateMany({
          where: { ...live(current.customerId), isDefault: true },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.update({
        where: { id: current.id },
        data: { ...columns, isDefault: current.isDefault || isDefault },
      });
    });
  }

  //COMMENT soft delete (orders will point at addresses); the newest left becomes the default
  remove(current: CustomerAddress): Promise<void> {
    return this.db.$transaction(async tx => {
      await tx.customerAddress.update({
        where: { id: current.id },
        data: { deletedAt: new Date(), isDefault: false },
      });
      if (!current.isDefault) {
        return;
      }
      const next = await tx.customerAddress.findFirst({
        where: live(current.customerId),
        orderBy: { createdAt: 'desc' },
      });
      if (next) {
        await tx.customerAddress.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    });
  }
}

import { IAuthUser } from '@modules/auth/interfaces';
import { StaffAccessService } from '@modules/staff/staff-access.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { AdminCustomerListQueryDto } from './admin-customer.dto';
import { AdminCustomerRepository } from './admin-customer.repository';
import {
  AdminCustomerDetail,
  AdminCustomerListItem,
  AdminCustomerPage,
  TopFavoriteResponse,
} from './admin-customer.response';

@Injectable()
export class AdminCustomerService {
  constructor(
    private readonly repository: AdminCustomerRepository,
    private readonly staffAccess: StaffAccessService,
  ) {}

  //COMMENT a text search is audited (that it happened, not what was typed)
  async list(
    query: AdminCustomerListQueryDto,
    actor: IAuthUser,
    ip?: string,
  ): Promise<AdminCustomerPage> {
    const { rows, total } = await this.repository.findPage(query);
    if (query.search) {
      await this.repository.audit({
        actorId: actor.id,
        action: 'customer.searched',
        ip,
      });
    }
    return {
      items: rows.map(row => new AdminCustomerListItem(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  //COMMENT every opened card is audited: personal data access stays traceable
  async findOne(
    id: string,
    actor: IAuthUser,
    ip?: string,
  ): Promise<AdminCustomerDetail> {
    const row = await this.repository.findDetail(id);
    if (!row) {
      throw new NotFoundException();
    }
    await this.repository.audit({
      actorId: actor.id,
      action: 'customer.viewed',
      targetId: id,
      ip,
    });
    //COMMENT the IP of consents is for ADMIN (and root) only
    return new AdminCustomerDetail(row, this.staffAccess.hasRole(actor, []));
  }

  topFavorites(): Promise<TopFavoriteResponse[]> {
    return this.repository.topFavorites();
  }
}

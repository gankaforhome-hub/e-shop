import { AuthAudience } from '@common/constants';
import { Audiences, CurrentUser, UUIDParam } from '@common/decorators';
import { IAuthUser } from '@modules/auth/interfaces';
import { StaffGuard, StaffRoles } from '@modules/staff/guards/staff.guard';
import { Controller, Get, Ip, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminCustomerListQueryDto } from './admin-customer.dto';
import {
  AdminCustomerDetail,
  AdminCustomerPage,
  TopFavoriteResponse,
} from './admin-customer.response';
import { AdminCustomerService } from './admin-customer.service';

//COMMENT read-only for now; personal data: ORDER_MANAGER (ADMIN and root pass every check)
@ApiTags('🙎 customers (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member with the role (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.ORDER_MANAGER)
@Controller('admin/customers')
export class AdminCustomerController {
  constructor(private readonly service: AdminCustomerService) {}

  @Get()
  @ApiOperation({
    summary: 'Customers, newest first; search by email, name or phone',
  })
  @ApiOkResponse({ type: AdminCustomerPage })
  list(
    @Query() query: AdminCustomerListQueryDto,
    @CurrentUser() actor: IAuthUser,
    @Ip() ip: string,
  ): Promise<AdminCustomerPage> {
    return this.service.list(query, actor, ip);
  }

  //COMMENT no personal data, so the catalog manager sees it too
  @Get('favorites/top')
  @StaffRoles(E_StaffRole.ORDER_MANAGER, E_StaffRole.CATALOG_MANAGER)
  @ApiOperation({ summary: 'The most saved SKUs (count of customers)' })
  @ApiOkResponse({ type: [TopFavoriteResponse] })
  topFavorites(): Promise<TopFavoriteResponse[]> {
    return this.service.topFavorites();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'One customer: profile, addresses, favorites, consent journal',
    description: 'Each call is written to the audit log (customer.viewed).',
  })
  @ApiOkResponse({ type: AdminCustomerDetail })
  @ApiNotFoundResponse()
  findOne(
    @UUIDParam('id') id: string,
    @CurrentUser() actor: IAuthUser,
    @Ip() ip: string,
  ): Promise<AdminCustomerDetail> {
    return this.service.findOne(id, actor, ip);
  }
}

import { AuthAudience } from '@common/constants';
import { Audiences, CurrentUser, UUIDParam } from '@common/decorators';
import { StaffGuard, StaffRoles } from '@modules/staff/guards/staff.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminSalesChannelService } from './admin-sales-channel.service';
import { SalesChannelDto, SalesChannelOrderDto } from './dto/sales-channel.dto';
import { AdminSalesChannelResponse } from './sales-channel.responses';

@ApiTags('📦 sales channels (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER)
@Controller('admin/sales-channels')
export class AdminSalesChannelController {
  constructor(private readonly service: AdminSalesChannelService) {}

  @Get()
  @ApiOperation({
    summary: 'Every sales channel (the site included), in order, with usage',
  })
  @ApiOkResponse({ type: [AdminSalesChannelResponse] })
  findAll(): Promise<AdminSalesChannelResponse[]> {
    return this.service.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a channel (it goes last)' })
  @ApiCreatedResponse({ type: AdminSalesChannelResponse })
  @ApiBadRequestResponse({ description: 'Invalid body' })
  @ApiConflictResponse({ description: 'name is already taken' })
  create(
    @Body() dto: SalesChannelDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminSalesChannelResponse> {
    return this.service.create(dto, { actorId, ip });
  }

  //COMMENT declared before :id, so "order" is not parsed as an id
  @Patch('order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Reorder channels' })
  @ApiNoContentResponse({ description: 'Saved' })
  @ApiBadRequestResponse({
    description: 'The list misses, repeats or adds a channel',
  })
  setOrder(
    @Body() dto: SalesChannelOrderDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.setOrder(dto, { actorId, ip });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Rename a channel or change its comment',
    description:
      'The body is the whole channel: a missing description clears it',
  })
  @ApiOkResponse({ type: AdminSalesChannelResponse })
  @ApiNotFoundResponse({ description: 'Unknown channel' })
  @ApiConflictResponse({ description: 'name is already taken' })
  update(
    @UUIDParam('id') id: string,
    @Body() dto: SalesChannelDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminSalesChannelResponse> {
    return this.service.update(id, dto, { actorId, ip });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an unused channel' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiNotFoundResponse({ description: 'Unknown channel' })
  @ApiConflictResponse({ description: 'Products are still in the channel' })
  remove(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.remove(id, { actorId, ip });
  }
}

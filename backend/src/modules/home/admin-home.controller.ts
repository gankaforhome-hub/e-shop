import { AuthAudience } from '@common/constants';
import { Audiences, CurrentUser } from '@common/decorators';
import { StaffGuard, StaffRoles } from '@modules/staff/guards/staff.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminHomeService } from './admin-home.service';
import { HomeFeaturedDto } from './dto/home-featured.dto';
import { HomeNewCollectionDto } from './dto/home-new-collection.dto';
import { HomeNewCollectionService } from './home-new-collection.service';
import { HomeFeaturedResponse } from './responses/home-featured.response';
import { AdminHomeNewCollectionResponse } from './responses/home-new-collection.response';

@ApiTags('🏠 home page (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CONTENT_EDITOR, E_StaffRole.CATALOG_MANAGER)
@Controller('admin/home')
export class AdminHomeController {
  constructor(
    private readonly service: AdminHomeService,
    private readonly newCollection: HomeNewCollectionService,
  ) {}

  @Get('featured')
  @ApiOperation({
    summary: 'The cards of the home "Recommended" block',
    description:
      'The block list and every product that can be listed. The storefront shows the visible listed products in order, in whole rows of four (4 or 8); without a list, or with fewer than 4 visible: new products, then the newest ones',
  })
  @ApiOkResponse({ type: HomeFeaturedResponse })
  findFeatured(): Promise<HomeFeaturedResponse> {
    return this.service.findFeatured();
  }

  @Put('featured')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Replace the block list (ordered; empty: new products automatically)',
  })
  @ApiNoContentResponse({ description: 'Saved' })
  @ApiBadRequestResponse({
    description: 'More than 8, repeats or an unknown product',
  })
  setFeatured(
    @Body() dto: HomeFeaturedDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.setFeatured(dto, { actorId, ip });
  }

  @Get('new-collection')
  @ApiOperation({
    summary: 'The home "New collection" block (below "Recommended")',
    description:
      'Empty and switched off until saved. Collections to pick from: GET /admin/banners/link-targets',
  })
  @ApiOkResponse({ type: AdminHomeNewCollectionResponse })
  findNewCollection(): Promise<AdminHomeNewCollectionResponse> {
    return this.newCollection.findAdmin();
  }

  @Put('new-collection')
  @ApiOperation({ summary: 'Replace the "New collection" block as a whole' })
  @ApiOkResponse({ type: AdminHomeNewCollectionResponse })
  @ApiBadRequestResponse({
    description:
      'Switched on without a collection, both photos or a subtitle in every language; an unknown collection or media',
  })
  saveNewCollection(
    @Body() dto: HomeNewCollectionDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminHomeNewCollectionResponse> {
    return this.newCollection.save(dto, { actorId, ip });
  }
}

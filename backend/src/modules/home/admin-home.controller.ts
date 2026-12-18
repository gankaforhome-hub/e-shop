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
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminHomeService } from './admin-home.service';
import { HomeFeaturedDto } from './dto/home-featured.dto';
import {
  HomeNewCollectionDto,
  ShownNewCollectionDto,
} from './dto/home-new-collection.dto';
import { HomeNewCollectionService } from './home-new-collection.service';
import { HomeFeaturedResponse } from './responses/home-featured.response';
import { AdminHomeNewCollectionResponse } from './responses/home-new-collection.response';

const NEW_COLLECTION_BAD_REQUEST =
  'Switched on without a collection, both photos or a subtitle in every language; an unknown collection or media';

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

  @Get('new-collections')
  @ApiOperation({
    summary: 'Entries of the home "New collection" block (below "Recommended")',
    description:
      'Drafts, the shown one first, then newest first. Collections to pick from: GET /admin/banners/link-targets',
  })
  @ApiOkResponse({ type: [AdminHomeNewCollectionResponse] })
  findNewCollections(): Promise<AdminHomeNewCollectionResponse[]> {
    return this.newCollection.findAll();
  }

  @Post('new-collections')
  @ApiOperation({ summary: 'Create an entry (a draft unless isActive)' })
  @ApiCreatedResponse({ type: AdminHomeNewCollectionResponse })
  @ApiBadRequestResponse({ description: NEW_COLLECTION_BAD_REQUEST })
  createNewCollection(
    @Body() dto: HomeNewCollectionDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminHomeNewCollectionResponse> {
    return this.newCollection.create(dto, { actorId, ip });
  }

  @Put('new-collections/shown')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Choose the entry shown on the storefront',
    description:
      'The one shown before is switched off; null: none (the static block)',
  })
  @ApiNoContentResponse({ description: 'Saved' })
  @ApiBadRequestResponse({
    description:
      'The entry lacks a collection, both photos or a subtitle in every language',
  })
  @ApiNotFoundResponse({ description: 'Entry not found' })
  setShownNewCollection(
    @Body() { id }: ShownNewCollectionDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.newCollection.setShown(id ?? null, { actorId, ip });
  }

  @Get('new-collections/:id')
  @ApiOperation({ summary: 'One entry' })
  @ApiOkResponse({ type: AdminHomeNewCollectionResponse })
  @ApiNotFoundResponse({ description: 'Entry not found' })
  findNewCollection(
    @UUIDParam('id') id: string,
  ): Promise<AdminHomeNewCollectionResponse> {
    return this.newCollection.findOne(id);
  }

  @Put('new-collections/:id')
  @ApiOperation({ summary: 'Replace an entry as a whole' })
  @ApiOkResponse({ type: AdminHomeNewCollectionResponse })
  @ApiBadRequestResponse({ description: NEW_COLLECTION_BAD_REQUEST })
  @ApiNotFoundResponse({ description: 'Entry not found' })
  updateNewCollection(
    @UUIDParam('id') id: string,
    @Body() dto: HomeNewCollectionDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminHomeNewCollectionResponse> {
    return this.newCollection.update(id, dto, { actorId, ip });
  }

  @Delete('new-collections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an entry (its photos stay in the library)' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiNotFoundResponse({ description: 'Entry not found' })
  removeNewCollection(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.newCollection.remove(id, { actorId, ip });
  }
}

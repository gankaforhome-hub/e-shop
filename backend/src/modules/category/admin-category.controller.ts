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
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminCategoryService } from './admin-category.service';
import {
  AdminCategoryResponse,
  CategoryImportResponse,
  ExternalCategoryListResponse,
} from './category.responses';
import {
  CategoryOrderDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto/category.dto';

@ApiTags('🗂️ categories (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER)
@Controller('admin/categories')
export class AdminCategoryController {
  constructor(private readonly service: AdminCategoryService) {}

  @Get()
  @ApiOperation({ summary: 'All site categories, inactive included, in order' })
  @ApiOkResponse({ type: [AdminCategoryResponse] })
  findAll(): Promise<AdminCategoryResponse[]> {
    return this.service.findAll();
  }

  //COMMENT the static paths are declared before :id
  @Get('external')
  @ApiOperation({
    summary: 'The CRM categories (mirror) and the site category each one feeds',
  })
  @ApiOkResponse({ type: ExternalCategoryListResponse })
  findExternal(): Promise<ExternalCategoryListResponse> {
    return this.service.findExternal();
  }

  @Post('external/import')
  @ApiOperation({
    summary: 'Read every category of the CRM into the mirror',
    description:
      'New ones are added, names refreshed, the ones the CRM no longer has are marked missing. Site categories are not changed.',
  })
  @ApiCreatedResponse({ type: CategoryImportResponse })
  @ApiServiceUnavailableResponse({ description: 'No CRM is configured' })
  @ApiBadGatewayResponse({ description: 'The CRM failed; nothing was changed' })
  importExternal(
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<CategoryImportResponse> {
    return this.service.importExternal({ actorId, ip });
  }

  @Patch('order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Reorder categories (every id, 1-based positions)' })
  @ApiNoContentResponse({ description: 'Saved' })
  @ApiBadRequestResponse({
    description: 'The list misses, repeats or adds a category',
  })
  setOrder(
    @Body() dto: CategoryOrderDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.setOrder(dto, { actorId, ip });
  }

  @Get(':id')
  @ApiOperation({ summary: 'One category with every translation' })
  @ApiOkResponse({ type: AdminCategoryResponse })
  @ApiNotFoundResponse({ description: 'Unknown category' })
  findOne(@UUIDParam('id') id: string): Promise<AdminCategoryResponse> {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a category (goes last)' })
  @ApiCreatedResponse({ type: AdminCategoryResponse })
  @ApiBadRequestResponse({
    description: 'Invalid body, unknown media or CRM category',
  })
  @ApiConflictResponse({
    description: 'slug is taken, or the CRM category feeds another category',
  })
  create(
    @Body() dto: CreateCategoryDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminCategoryResponse> {
    return this.service.create(dto, { actorId, ip });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change a category',
    description:
      'Omitted fields stay as they are. Listed translations are created or replaced whole. externalCategoryId relinks it to another CRM category (null unlinks).',
  })
  @ApiOkResponse({ type: AdminCategoryResponse })
  @ApiBadRequestResponse({
    description: 'Invalid body, unknown media or CRM category',
  })
  @ApiNotFoundResponse({ description: 'Unknown category' })
  @ApiConflictResponse({
    description: 'slug is taken, or the CRM category feeds another category',
  })
  update(
    @UUIDParam('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminCategoryResponse> {
    return this.service.update(id, dto, { actorId, ip });
  }

  @Post(':id/crm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send the category to the CRM',
    description:
      'Saving an active category does it automatically; this retries after a CRM failure or sends an inactive one. A linked category is returned unchanged; otherwise a free CRM category with the same uk title is linked, else one is created.',
  })
  @ApiOkResponse({ type: AdminCategoryResponse })
  @ApiNotFoundResponse({ description: 'Unknown category' })
  @ApiServiceUnavailableResponse({ description: 'No CRM is configured' })
  @ApiBadGatewayResponse({ description: 'The CRM failed; nothing was changed' })
  pushToCrm(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminCategoryResponse> {
    return this.service.pushToCrm(id, { actorId, ip });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a category',
    description:
      'Its translations go too; the image stays in the media library',
  })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiNotFoundResponse({ description: 'Unknown category' })
  remove(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.remove(id, { actorId, ip });
  }
}

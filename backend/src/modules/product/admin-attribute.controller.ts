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
  Param,
  Patch,
  Post,
  Put,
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
import { AdminAttributeService } from './admin-attribute.service';
import {
  AttributeOrderDto,
  AttributeValueOrderDto,
  CategoryAttributesDto,
  CreateAttributeDto,
  CreateAttributeValueDto,
  UpdateAttributeDto,
  UpdateAttributeValueDto,
} from './dto/attribute.dto';
import { AttributeResponse } from './product.responses';

const NOT_FOUND = 'Unknown attribute or value';

@ApiTags('🏷️ attributes (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER)
@Controller('admin/attributes')
export class AdminAttributeController {
  constructor(private readonly service: AdminAttributeService) {}

  @Get()
  @ApiOperation({
    summary: 'The attribute dictionary',
    description:
      'Every attribute with its values (uk/en labels, swatches, usage) and the categories that use it',
  })
  @ApiOkResponse({ type: [AttributeResponse] })
  findAll(): Promise<AttributeResponse[]> {
    return this.service.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Create an attribute',
    description:
      'key, type and level never change afterwards. A new attribute goes last; it shows on the site once a category has it and a product stores it',
  })
  @ApiCreatedResponse({ type: AttributeResponse })
  @ApiBadRequestResponse({
    description:
      'Invalid body; a unit on a non-NUMBER attribute; values on a non-list type; a variant attribute that is not ENUM / NUMBER',
  })
  @ApiConflictResponse({ description: 'key is taken' })
  create(
    @Body() dto: CreateAttributeDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.create(dto, { actorId, ip });
  }

  @Patch('order')
  @ApiOperation({
    summary:
      'Order of the attributes (product page specifications, variant options)',
  })
  @ApiOkResponse({ type: [AttributeResponse] })
  @ApiBadRequestResponse({ description: 'The list is not every key once' })
  reorder(
    @Body() dto: AttributeOrderDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse[]> {
    return this.service.reorder(dto, { actorId, ip });
  }

  @Put('categories/:categoryId')
  @ApiOperation({
    summary: 'The attributes of a category, in form and filter order',
    description:
      'Replaces the list. An attribute that products of the category store can not be taken away',
  })
  @ApiOkResponse({ type: [AttributeResponse] })
  @ApiBadRequestResponse({ description: 'Unknown attribute' })
  @ApiNotFoundResponse({ description: 'Unknown category' })
  @ApiConflictResponse({ description: 'Products of the category use it' })
  setCategoryAttributes(
    @UUIDParam('categoryId') categoryId: string,
    @Body() dto: CategoryAttributesDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse[]> {
    return this.service.setCategoryAttributes(categoryId, dto, {
      actorId,
      ip,
    });
  }

  @Get(':key')
  @ApiOperation({ summary: 'One attribute' })
  @ApiOkResponse({ type: AttributeResponse })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  findOne(@Param('key') key: string): Promise<AttributeResponse> {
    return this.service.findOne(key);
  }

  @Patch(':key')
  @ApiOperation({ summary: 'Names, unit, filter group on / off' })
  @ApiOkResponse({ type: AttributeResponse })
  @ApiBadRequestResponse({ description: 'A unit on a non-NUMBER attribute' })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  update(
    @Param('key') key: string,
    @Body() dto: UpdateAttributeDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.update(key, dto, { actorId, ip });
  }

  @Delete(':key')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an unused attribute' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: NOT_FOUND })
  @ApiConflictResponse({ description: 'Products store it' })
  remove(
    @Param('key') key: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.remove(key, { actorId, ip });
  }

  @Post(':key/values')
  @ApiOperation({ summary: 'Add a value (goes last)' })
  @ApiCreatedResponse({ type: AttributeResponse })
  @ApiBadRequestResponse({ description: 'Not a list attribute; invalid body' })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  @ApiConflictResponse({ description: 'valueKey is taken' })
  createValue(
    @Param('key') key: string,
    @Body() dto: CreateAttributeValueDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.createValue(key, dto, { actorId, ip });
  }

  @Patch(':key/values/order')
  @ApiOperation({ summary: 'Order of the values (filter options, form)' })
  @ApiOkResponse({ type: AttributeResponse })
  @ApiBadRequestResponse({ description: 'The list is not every id once' })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  reorderValues(
    @Param('key') key: string,
    @Body() dto: AttributeValueOrderDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.reorderValues(key, dto, { actorId, ip });
  }

  @Patch(':key/values/:id')
  @ApiOperation({
    summary: 'Labels and swatch of a value (its key never changes)',
  })
  @ApiOkResponse({ type: AttributeResponse })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  updateValue(
    @Param('key') key: string,
    @UUIDParam('id') id: string,
    @Body() dto: UpdateAttributeValueDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.updateValue(key, id, dto, { actorId, ip });
  }

  @Delete(':key/values/:id')
  @ApiOperation({ summary: 'Delete an unused value' })
  @ApiOkResponse({ type: AttributeResponse })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  @ApiConflictResponse({ description: 'Products store it' })
  removeValue(
    @Param('key') key: string,
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AttributeResponse> {
    return this.service.removeValue(key, id, { actorId, ip });
  }
}

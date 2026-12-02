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
  Query,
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
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import { AdminProductService } from './admin-product.service';
import {
  AdminProductListQueryDto,
  CreateProductDto,
  ProductOrderDto,
  UpdateProductDto,
} from './dto/product.dto';
import {
  AdminProductListResponse,
  AdminProductOrderResponse,
  AdminProductResponse,
} from './product.responses';

const BAD_REQUEST =
  'Invalid body; unknown category, collection, media or attribute value; a variant attribute on the product (or the other way round); the product can not be published as it is';
const CONFLICT =
  'slug or SKU is taken; a variant sent to the CRM would change or go; no free product or variant number';

@ApiTags('📦 products (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Not an active staff member (a member with a key must confirm the session with it)',
})
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER)
@Controller('admin/products')
export class AdminProductController {
  constructor(private readonly service: AdminProductService) {}

  @Get()
  @ApiOperation({
    summary: 'Products, latest change first',
    description: 'search matches a title (any language), a slug or a SKU',
  })
  @ApiOkResponse({ type: AdminProductListResponse })
  findList(
    @Query() query: AdminProductListQueryDto,
  ): Promise<AdminProductListResponse> {
    return this.service.findList(query);
  }

  //COMMENT both "order" routes are declared before :id, so "order" is not parsed as an id
  @Get('order')
  @ApiOperation({
    summary: 'Every product in the storefront order',
    description: 'For the drag-and-drop list: any status, no paging',
  })
  @ApiOkResponse({ type: AdminProductOrderResponse })
  findOrder(): Promise<AdminProductOrderResponse> {
    return this.service.findOrder();
  }

  @Patch('order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Reorder products',
    description:
      'Every product id in the new order; sortOrder becomes the 1-based position. The storefront shows products in this order within each stock tier.',
  })
  @ApiNoContentResponse({ description: 'Saved' })
  @ApiBadRequestResponse({
    description: 'The list misses, repeats or adds a product',
  })
  setOrder(
    @Body() dto: ProductOrderDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.setOrder(dto, { actorId, ip });
  }

  @Get(':id')
  @ApiOperation({
    summary: 'One product with its variants and every translation',
  })
  @ApiOkResponse({ type: AdminProductResponse })
  @ApiNotFoundResponse({ description: 'Unknown product' })
  findOne(@UUIDParam('id') id: string): Promise<AdminProductResponse> {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a product (a draft unless status says otherwise)',
    description:
      'Every variant SKU is built by the API: <collection>-<category>-<product>-<variant>, e.g. 001-PL-007-01',
  })
  @ApiCreatedResponse({ type: AdminProductResponse })
  @ApiBadRequestResponse({ description: BAD_REQUEST })
  @ApiConflictResponse({ description: CONFLICT })
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminProductResponse> {
    return this.service.create(dto, { actorId, ip });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change a product',
    description:
      'Omitted fields stay. Listed translations are replaced whole. media, attributes and variants replace the stored lists (variants matched by id; a stored one missing from the list is deleted). Another category drops the attributes it lacks; another collection gives the product that collection the next number. After a category or collection change the SKUs not yet sent to the CRM are rebuilt (variant numbers kept; favorites follow).',
  })
  @ApiOkResponse({ type: AdminProductResponse })
  @ApiBadRequestResponse({ description: BAD_REQUEST })
  @ApiNotFoundResponse({ description: 'Unknown product' })
  @ApiConflictResponse({ description: CONFLICT })
  update(
    @UUIDParam('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminProductResponse> {
    return this.service.update(id, dto, { actorId, ip });
  }

  @Post(':id/crm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send the product to the CRM again',
    description:
      'Every save already queues the push; this re-queues it at once (after a failure). The answer carries crm.state = pending',
  })
  @ApiOkResponse({ type: AdminProductResponse })
  @ApiBadRequestResponse({
    description: 'Archived or without an active variant: nothing to send',
  })
  @ApiNotFoundResponse({ description: 'Unknown product' })
  @ApiServiceUnavailableResponse({ description: 'No CRM is configured' })
  pushToCrm(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AdminProductResponse> {
    return this.service.pushToCrm(id, { actorId, ip });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a product that was never published or sent to the CRM',
    description:
      'Others are archived (status ARCHIVED). Images stay in the media library',
  })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiNotFoundResponse({ description: 'Unknown product' })
  @ApiConflictResponse({ description: 'Published or in the CRM: archive it' })
  remove(
    @UUIDParam('id') id: string,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<void> {
    return this.service.remove(id, { actorId, ip });
  }
}

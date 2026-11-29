import { SkipAuth } from '@common/decorators';
import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductService } from './product.service';
import { PublicProductResponse } from './public-product.responses';

@ApiTags('📦 products')
@SkipAuth()
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({
    summary: 'Published products, newest first',
    description:
      'Only products whose category and collection are visible, with their active variants. Texts of every language: the storefront searches them all and picks the page language itself (uk fallback).',
  })
  @ApiOkResponse({ type: [PublicProductResponse] })
  findAll(): Promise<PublicProductResponse[]> {
    return this.productService.findAll();
  }
}

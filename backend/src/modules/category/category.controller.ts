import { SkipAuth } from '@common/decorators';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import { CategoryResponse } from './category.responses';
import { CategoryService } from './category.service';
import { CategoryQueryDto } from './dto/category.dto';

@ApiTags('🗂️ categories')
@SkipAuth()
@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  @ApiOperation({ summary: 'Active categories, in display order' })
  @ApiOkResponse({ type: [CategoryResponse] })
  findAll(@Query() { lang }: CategoryQueryDto): Promise<CategoryResponse[]> {
    return this.categoryService.findAll(lang ?? E_Locale.uk);
  }
}

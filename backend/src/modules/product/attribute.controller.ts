import { SkipAuth } from '@common/decorators';
import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttributeService } from './attribute.service';
import { PublicAttributeResponse } from './attribute.responses';

@ApiTags('🏷️ attributes')
@SkipAuth()
@Controller('attributes')
export class AttributeController {
  constructor(private readonly service: AttributeService) {}

  @Get()
  @ApiOperation({
    summary: 'The attribute dictionary, in order',
    description:
      'Names and value labels of every language, swatches, units, and the visible categories that have each attribute (their filter groups). The storefront picks the page language itself (uk fallback).',
  })
  @ApiOkResponse({ type: [PublicAttributeResponse] })
  findAll(): Promise<PublicAttributeResponse[]> {
    return this.service.findAll();
  }
}

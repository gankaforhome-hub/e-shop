import { SkipAuth } from '@common/decorators';
import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import {
  SlugRedirectParamsDto,
  SlugRedirectQueryDto,
  SlugRedirectResponse,
} from './slug-redirect.dto';
import { SlugRedirectService } from './slug-redirect.service';

@ApiTags('↪️ slug redirects')
@SkipAuth()
@Controller('slug-redirects')
export class SlugRedirectController {
  constructor(private readonly service: SlugRedirectService) {}

  //COMMENT the storefront asks this when a collection or category slug is unknown (→ 301)
  @Get(':type/:slug')
  @ApiOperation({
    summary: 'Where an old collection / category slug leads now',
  })
  @ApiOkResponse({ type: SlugRedirectResponse })
  @ApiNotFoundResponse({
    description: 'No such old slug, or its entity is hidden',
  })
  resolve(
    @Param() { type, slug }: SlugRedirectParamsDto,
    @Query() { lang }: SlugRedirectQueryDto,
  ): Promise<SlugRedirectResponse> {
    return this.service.resolve(type, slug, lang ?? E_Locale.uk);
  }
}

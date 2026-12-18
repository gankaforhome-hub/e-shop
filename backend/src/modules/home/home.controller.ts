import { SkipAuth } from '@common/decorators';
import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import { HomeQueryDto } from './dto/home-new-collection.dto';
import { HomeNewCollectionService } from './home-new-collection.service';
import { HomeNewCollectionResponse } from './responses/home-new-collection.response';

@ApiTags('🏠 home page')
@SkipAuth()
@Controller('home')
export class HomeController {
  constructor(private readonly newCollection: HomeNewCollectionService) {}

  @Get('new-collection')
  @ApiOperation({
    summary: 'The home "New collection" block',
    description:
      'Switched on, its collection visible, both photos and a subtitle',
  })
  @ApiOkResponse({ type: HomeNewCollectionResponse })
  @ApiNotFoundResponse({
    description: 'Not shown: the storefront keeps its static block',
  })
  findNewCollection(
    @Query() { lang }: HomeQueryDto,
  ): Promise<HomeNewCollectionResponse> {
    return this.newCollection.findPublic(lang ?? E_Locale.uk);
  }
}

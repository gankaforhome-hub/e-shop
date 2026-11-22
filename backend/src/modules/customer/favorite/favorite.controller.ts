import { CurrentUser } from '@common/decorators';
import { IAuthUser } from '@modules/auth/interfaces';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FavoriteSkuParamDto } from './favorite.dto';
import { FavoriteResponse } from './favorite.response';
import { FavoriteService } from './favorite.service';

//COMMENT storefront sessions only (the default audience); one favorite = one SKU
@ApiTags('🙎‍♂️ customer')
@ApiBearerAuth()
@Controller('user/me/favorites')
export class FavoriteController {
  constructor(private readonly favoriteService: FavoriteService) {}

  @Get()
  @ApiOperation({ summary: 'saved SKUs, newest first' })
  async list(@CurrentUser() actor: IAuthUser): Promise<FavoriteResponse[]> {
    const favorites = await this.favoriteService.list(actor.id);
    return favorites.map(favorite => new FavoriteResponse(favorite));
  }

  @Put(':sku')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'save a SKU (idempotent)' })
  @ApiConflictResponse({ description: 'The account reached the limit' })
  add(
    @CurrentUser() actor: IAuthUser,
    @Param() { sku }: FavoriteSkuParamDto,
  ): Promise<void> {
    return this.favoriteService.add(actor.id, sku);
  }

  @Delete(':sku')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'remove a SKU (idempotent)' })
  remove(
    @CurrentUser() actor: IAuthUser,
    @Param() { sku }: FavoriteSkuParamDto,
  ): Promise<void> {
    return this.favoriteService.remove(actor.id, sku);
  }
}

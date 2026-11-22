import { CurrentUser } from '@common/decorators';
import { IAuthUser } from '@modules/auth/interfaces';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AddressDto, AddressIdParamDto } from './address.dto';
import { AddressResponse } from './address.mapper';
import { AddressService } from './address.service';

//COMMENT storefront sessions only (the default audience); the shape is the storefront's `savedAddressSchema`
@ApiTags('🙎‍♂️ customer')
@ApiBearerAuth()
@Controller('user/me/addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  @ApiOperation({ summary: 'saved addresses, default first' })
  async list(@CurrentUser() actor: IAuthUser): Promise<AddressResponse[]> {
    const addresses = await this.addressService.list(actor.id);
    return addresses.map(address => new AddressResponse(address));
  }

  @Post()
  @ApiOperation({
    summary: 'save an address (the first one becomes the default)',
  })
  @ApiConflictResponse({ description: 'The account reached the limit' })
  async create(
    @CurrentUser() actor: IAuthUser,
    @Body() dto: AddressDto,
  ): Promise<AddressResponse> {
    return new AddressResponse(await this.addressService.create(actor.id, dto));
  }

  @Put(':id')
  @ApiOperation({ summary: 'replace an address' })
  @ApiNotFoundResponse()
  async update(
    @CurrentUser() actor: IAuthUser,
    @Param() { id }: AddressIdParamDto,
    @Body() dto: AddressDto,
  ): Promise<AddressResponse> {
    return new AddressResponse(
      await this.addressService.update(actor.id, id, dto),
    );
  }

  @Post(':id/default')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'make an address the default' })
  @ApiNotFoundResponse()
  async setDefault(
    @CurrentUser() actor: IAuthUser,
    @Param() { id }: AddressIdParamDto,
  ): Promise<AddressResponse> {
    return new AddressResponse(
      await this.addressService.setDefault(actor.id, id),
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'delete an address (the newest left becomes the default)',
  })
  @ApiNotFoundResponse()
  remove(
    @CurrentUser() actor: IAuthUser,
    @Param() { id }: AddressIdParamDto,
  ): Promise<void> {
    return this.addressService.remove(actor.id, id);
  }
}

import { DatabaseModule } from '@database/database.module';
import { PasswordService } from '@modules/password/password.service';
import { Module } from '@nestjs/common';
import { AddressController } from './address/address.controller';
import { AddressRepository } from './address/address.repository';
import { AddressService } from './address/address.service';
import { CustomerController } from './customer.controller';
import { CustomerRepository } from './customer.repository';
import { CustomerService } from './customer.service';
import { FavoriteController } from './favorite/favorite.controller';
import { FavoriteRepository } from './favorite/favorite.repository';
import { FavoriteService } from './favorite/favorite.service';

//COMMENT storefront customers; staff accounts are in the staff module, never here
@Module({
  imports: [DatabaseModule],
  controllers: [CustomerController, FavoriteController, AddressController],
  providers: [
    AddressRepository,
    AddressService,
    CustomerRepository,
    CustomerService,
    FavoriteRepository,
    FavoriteService,
    PasswordService,
  ],
  exports: [CustomerService, PasswordService],
})
export class CustomerModule {}

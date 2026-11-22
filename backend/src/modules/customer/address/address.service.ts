import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CustomerAddress } from '@prisma/client';
import { AddressDto } from './address.dto';
import { getAddressIssue, toAddressColumns } from './address.mapper';
import { AddressRepository } from './address.repository';

//COMMENT a cap against abuse; far above what a shopper keeps
export const MAX_ADDRESSES = 20;

@Injectable()
export class AddressService {
  constructor(private readonly addressRepository: AddressRepository) {}

  list(customerId: string): Promise<CustomerAddress[]> {
    return this.addressRepository.findAll(customerId);
  }

  async create(customerId: string, dto: AddressDto): Promise<CustomerAddress> {
    this.assertComplete(dto);
    if ((await this.addressRepository.count(customerId)) >= MAX_ADDRESSES) {
      throw new ConflictException(
        `No more than ${MAX_ADDRESSES} addresses per account`,
      );
    }
    return this.addressRepository.create(
      customerId,
      toAddressColumns(dto),
      dto.isDefault,
    );
  }

  async update(
    customerId: string,
    id: string,
    dto: AddressDto,
  ): Promise<CustomerAddress> {
    this.assertComplete(dto);
    return this.addressRepository.update(
      await this.findOwn(customerId, id),
      toAddressColumns(dto),
      dto.isDefault,
    );
  }

  async setDefault(customerId: string, id: string): Promise<CustomerAddress> {
    return this.addressRepository.update(
      await this.findOwn(customerId, id),
      {},
      true,
    );
  }

  async remove(customerId: string, id: string): Promise<void> {
    await this.addressRepository.remove(await this.findOwn(customerId, id));
  }

  //COMMENT someone else's id answers 404 like a missing one: existence stays private
  private async findOwn(
    customerId: string,
    id: string,
  ): Promise<CustomerAddress> {
    const address = await this.addressRepository.findOne(customerId, id);
    if (!address) {
      throw new NotFoundException();
    }
    return address;
  }

  private assertComplete(dto: AddressDto): void {
    const issue = getAddressIssue(dto);
    if (issue) {
      throw new BadRequestException(issue);
    }
  }
}

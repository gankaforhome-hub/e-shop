import { AddressResponse } from '@modules/customer/address/address.mapper';
import { toIsoDate } from '@modules/customer/birth-date.util';
import { ApiProperty } from '@nestjs/swagger';
import {
  E_ConsentSource,
  E_ConsentType,
  E_IdentityProvider,
  E_Locale,
} from '@prisma/client';
import {
  type CustomerDetailRow,
  type CustomerListRow,
} from './admin-customer.repository';

//COMMENT never a password hash, a token or a provider's user id
export class AdminCustomerListItem {
  @ApiProperty() id: string;
  @ApiProperty() email: string;
  @ApiProperty({ nullable: true }) firstName: string | null;
  @ApiProperty({ nullable: true }) lastName: string | null;
  @ApiProperty({ nullable: true, description: 'E.164' }) phone: string | null;
  @ApiProperty() emailVerified: boolean;
  @ApiProperty() marketingEmail: boolean;
  @ApiProperty() hasGoogle: boolean;
  @ApiProperty() hasPassword: boolean;
  @ApiProperty({ enum: E_Locale }) locale: E_Locale;
  @ApiProperty() favoritesCount: number;
  @ApiProperty() createdAt: Date;

  constructor(row: CustomerListRow) {
    this.id = row.id;
    this.email = row.email;
    this.firstName = row.firstName;
    this.lastName = row.lastName;
    this.phone = row.phone;
    this.emailVerified = row.emailVerifiedAt !== null;
    this.marketingEmail = row.marketingEmail;
    this.hasGoogle = row.identities.some(
      identity => identity.provider === E_IdentityProvider.GOOGLE,
    );
    this.hasPassword = row.password !== null;
    this.locale = row.locale;
    this.favoritesCount = row._count.favorites;
    this.createdAt = row.createdAt;
  }
}

export class AdminCustomerPage {
  @ApiProperty({ type: [AdminCustomerListItem] })
  items: AdminCustomerListItem[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}

export class AdminConsentEntry {
  @ApiProperty({ enum: E_ConsentType }) type: E_ConsentType;
  @ApiProperty() granted: boolean;
  @ApiProperty({ nullable: true }) version: string | null;
  @ApiProperty({ enum: E_ConsentSource }) source: E_ConsentSource;
  @ApiProperty({ nullable: true, description: 'Only for ADMIN' })
  ip: string | null;
  @ApiProperty() createdAt: Date;
}

export class AdminCustomerDetail extends AdminCustomerListItem {
  @ApiProperty({ nullable: true }) phoneVerifiedAt: Date | null;
  @ApiProperty({ nullable: true, example: '1990-05-15' })
  birthDate: string | null;
  @ApiProperty({ nullable: true }) emailVerifiedAt: Date | null;
  @ApiProperty() updatedAt: Date;
  @ApiProperty() identities: {
    provider: E_IdentityProvider;
    email: string;
    createdAt: Date;
    lastUsedAt: Date | null;
  }[];
  @ApiProperty({ type: [AddressResponse] }) addresses: AddressResponse[];
  @ApiProperty() favorites: { sku: string; createdAt: Date }[];
  @ApiProperty({
    type: [AdminConsentEntry],
    description:
      'The journal, newest first; the current state is the newest row per type',
  })
  consents: AdminConsentEntry[];

  constructor(row: CustomerDetailRow, showIp: boolean) {
    super({
      ...row,
      _count: { favorites: row.favorites.length },
    });
    this.phoneVerifiedAt = row.phoneVerifiedAt;
    this.birthDate = toIsoDate(row.birthDate);
    this.emailVerifiedAt = row.emailVerifiedAt;
    this.updatedAt = row.updatedAt;
    this.identities = row.identities;
    this.addresses = row.addresses.map(address => new AddressResponse(address));
    this.favorites = row.favorites.map(({ sku, createdAt }) => ({
      sku,
      createdAt,
    }));
    this.consents = row.consents.map(consent => ({
      type: consent.type,
      granted: consent.granted,
      version: consent.version,
      source: consent.source,
      ip: showIp ? consent.ip : null,
      createdAt: consent.createdAt,
    }));
  }
}

export class TopFavoriteResponse {
  @ApiProperty({ example: '001-01-007-02' }) sku: string;
  @ApiProperty({ description: 'Customers who saved it' }) count: number;
}

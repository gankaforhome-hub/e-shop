import {
  CustomerAddress,
  E_DeliveryMethod,
  E_DeliveryRegion,
} from '@prisma/client';
import { AddressDto, AddressMethod, AddressRegion } from './address.dto';

const REGION_TO_DB: Record<AddressRegion, E_DeliveryRegion> = {
  ua: E_DeliveryRegion.UA,
  international: E_DeliveryRegion.INTERNATIONAL,
};

const METHOD_TO_DB: Record<AddressMethod, E_DeliveryMethod> = {
  nova_poshta_branch: E_DeliveryMethod.NOVA_POSHTA_BRANCH,
  nova_poshta_locker: E_DeliveryMethod.NOVA_POSHTA_LOCKER,
  nova_poshta_courier: E_DeliveryMethod.NOVA_POSHTA_COURIER,
  scheduled_courier: E_DeliveryMethod.SCHEDULED_COURIER,
  international: E_DeliveryMethod.UKRPOSHTA_INTERNATIONAL,
};

const REGION_FROM_DB: Record<E_DeliveryRegion, AddressRegion> = {
  UA: 'ua',
  INTERNATIONAL: 'international',
};

const METHOD_FROM_DB: Record<E_DeliveryMethod, AddressMethod> = {
  NOVA_POSHTA_BRANCH: 'nova_poshta_branch',
  NOVA_POSHTA_LOCKER: 'nova_poshta_locker',
  NOVA_POSHTA_COURIER: 'nova_poshta_courier',
  SCHEDULED_COURIER: 'scheduled_courier',
  UKRPOSHTA_INTERNATIONAL: 'international',
};

const POINT_METHODS: readonly AddressMethod[] = [
  'nova_poshta_branch',
  'nova_poshta_locker',
];
const STREET_METHODS: readonly AddressMethod[] = [
  'nova_poshta_courier',
  'scheduled_courier',
];

/** The columns of an address; the fields of other delivery methods are dropped (null). */
export function toAddressColumns(dto: AddressDto) {
  const method = dto.deliveryMethod;
  const isPoint = POINT_METHODS.includes(method);
  const isStreet = STREET_METHODS.includes(method);
  const isInternational = method === 'international';

  return {
    region: REGION_TO_DB[dto.region],
    deliveryMethod: METHOD_TO_DB[method],
    recipientFirstName: dto.firstName,
    recipientLastName: dto.lastName,
    recipientPhone: dto.phone,
    city: dto.city,
    warehouseLabel: isPoint ? (dto.npPoint ?? null) : null,
    street: isStreet ? (dto.street ?? null) : null,
    house: isStreet ? (dto.house ?? null) : null,
    flat: isStreet ? (dto.flat ?? null) : null,
    country: isInternational ? (dto.country ?? null) : null,
    postalCode: isInternational ? (dto.postalCode ?? null) : null,
    addressLine: isInternational ? (dto.address ?? null) : null,
  };
}

export type AddressColumns = ReturnType<typeof toAddressColumns>;

/**
 * The first broken rule of the method (`null` when the address is complete), the same as the
 * storefront form: region and method agree, each method has its own required fields.
 */
export function getAddressIssue(dto: AddressDto): string | null {
  const method = dto.deliveryMethod;
  const isUkraineMethod = method !== 'international';
  if ((dto.region === 'ua') !== isUkraineMethod) {
    return 'deliveryMethod does not match region';
  }
  if (isUkraineMethod && !dto.phone.startsWith('+380')) {
    return 'phone must be Ukrainian for delivery in Ukraine';
  }
  if (POINT_METHODS.includes(method) && !dto.npPoint) {
    return 'npPoint is required';
  }
  if (STREET_METHODS.includes(method) && (!dto.street || !dto.house)) {
    return 'street and house are required';
  }
  if (!isUkraineMethod && (!dto.country || !dto.postalCode || !dto.address)) {
    return 'country, postalCode and address are required';
  }
  return null;
}

/** The storefront contract (`savedAddressSchema`). */
export class AddressResponse {
  id: string;
  region: AddressRegion;
  deliveryMethod: AddressMethod;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  npPoint: string | null;
  street: string | null;
  house: string | null;
  flat: string | null;
  country: string | null;
  postalCode: string | null;
  address: string | null;
  isDefault: boolean;

  constructor(address: CustomerAddress) {
    this.id = address.id;
    this.region = REGION_FROM_DB[address.region];
    this.deliveryMethod = METHOD_FROM_DB[address.deliveryMethod];
    this.firstName = address.recipientFirstName;
    this.lastName = address.recipientLastName;
    this.phone = address.recipientPhone;
    this.city = address.city;
    this.npPoint = address.warehouseLabel;
    this.street = address.street;
    this.house = address.house;
    this.flat = address.flat;
    this.country = address.country;
    this.postalCode = address.postalCode;
    this.address = address.addressLine;
    this.isDefault = address.isDefault;
  }
}

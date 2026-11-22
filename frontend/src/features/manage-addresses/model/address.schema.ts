import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { z } from 'zod';

import { type AddressInput, type SavedAddress } from '@/entities/address';
import {
  deliveryMethods,
  deliveryRegions,
  ukraineDeliveryMethods,
  type DeliveryMethod,
  type DeliveryRegion,
} from '@/entities/order';
import { type CommonDict } from '@/shared/i18n/types';

// Same validation wording as the checkout form (`common.checkout.validation`)
export type AddressValidationKey = keyof CommonDict['checkout']['validation'];
type TranslateFn = (key: AddressValidationKey) => string;

const SHORT_TEXT_MAX = 100;
const ADDRESS_MAX = 200;
const NAME_PATTERN = /^\p{L}[\p{L}\s'’ʼ-]*$/u;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/;

const POINT_METHODS: readonly DeliveryMethod[] = [
  'nova_poshta_branch',
  'nova_poshta_locker',
];
const STREET_METHODS: readonly DeliveryMethod[] = [
  'nova_poshta_courier',
  'scheduled_courier',
];

export const isPointMethod = (method: DeliveryMethod) =>
  POINT_METHODS.includes(method);
export const isStreetMethod = (method: DeliveryMethod) =>
  STREET_METHODS.includes(method);

// The phone input emits digits without "+"
const toE164 = (value: string) => (value.startsWith('+') ? value : `+${value}`);

const orNull = (value: string) => value || null;

/** Raw values of the form: every text field is a string, "" when empty. */
export interface AddressFormFields {
  region: DeliveryRegion;
  deliveryMethod: DeliveryMethod;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  npPoint: string;
  street: string;
  house: string;
  flat: string;
  country: string;
  postalCode: string;
  address: string;
  isDefault: boolean;
}

/** Blank fields and fields of another delivery method become `null`, as the API contract expects. */
function toAddressInput(values: AddressFormFields): AddressInput {
  const isUkraine = values.region === 'ua';
  const method = values.deliveryMethod;
  const phone = toE164(values.phone);

  return {
    region: values.region,
    deliveryMethod: method,
    firstName: values.firstName,
    lastName: values.lastName,
    phone: parsePhoneNumberFromString(phone)?.number ?? phone,
    city: values.city,
    npPoint: isUkraine && isPointMethod(method) ? orNull(values.npPoint) : null,
    street: isUkraine && isStreetMethod(method) ? orNull(values.street) : null,
    house: isUkraine && isStreetMethod(method) ? orNull(values.house) : null,
    flat: isUkraine && isStreetMethod(method) ? orNull(values.flat) : null,
    country: isUkraine ? null : orNull(values.country),
    postalCode: isUkraine ? null : orNull(values.postalCode),
    address: isUkraine ? null : orNull(values.address),
    isDefault: values.isDefault,
  };
}

export const getAddressFormSchema = (t: TranslateFn) => {
  const text = (max = SHORT_TEXT_MAX) =>
    z.string().trim().max(max, t('tooLong'));

  return z
    .object({
      region: z.enum(deliveryRegions),
      deliveryMethod: z.enum(deliveryMethods),
      firstName: text()
        .min(1, t('firstNameRequired'))
        .regex(NAME_PATTERN, t('nameInvalid')),
      lastName: text()
        .min(1, t('lastNameRequired'))
        .regex(NAME_PATTERN, t('nameInvalid')),
      phone: z.string().trim().min(1, t('phoneRequired')),
      city: text(),
      npPoint: text(ADDRESS_MAX),
      street: text(),
      house: text(20),
      flat: text(20),
      country: text(),
      postalCode: text(20),
      address: text(ADDRESS_MAX),
      isDefault: z.boolean(),
    })
    .superRefine((values, ctx) => {
      const requireField = (
        field: keyof typeof values,
        message: AddressValidationKey,
      ) => {
        if (!values[field]) {
          ctx.addIssue({ code: 'custom', path: [field], message: t(message) });
        }
      };

      const isUkraine = values.region === 'ua';
      const method = values.deliveryMethod;

      if (values.phone) {
        const phone = parsePhoneNumberFromString(toE164(values.phone));
        if (!phone?.isValid()) {
          ctx.addIssue({
            code: 'custom',
            path: ['phone'],
            message: t('phoneInvalid'),
          });
        } else if (isUkraine && phone.country !== 'UA') {
          ctx.addIssue({
            code: 'custom',
            path: ['phone'],
            message: t('phoneUaInvalid'),
          });
        }
      }

      // Region and method must agree; the form keeps them in sync, this guards the server
      const isUkraineMethod = (
        ukraineDeliveryMethods as readonly DeliveryMethod[]
      ).includes(method);
      if (isUkraine !== isUkraineMethod) {
        ctx.addIssue({ code: 'custom', path: ['deliveryMethod'], message: '' });
      }

      requireField('city', 'cityRequired');

      if (isUkraine) {
        if (method === 'nova_poshta_branch') {
          requireField('npPoint', 'branchRequired');
        }
        if (method === 'nova_poshta_locker') {
          requireField('npPoint', 'lockerRequired');
        }
        if (isStreetMethod(method)) {
          requireField('street', 'streetRequired');
          requireField('house', 'houseRequired');
        }
      } else {
        requireField('country', 'countryRequired');
        requireField('postalCode', 'postalCodeRequired');
        requireField('address', 'addressRequired');
        if (values.postalCode && !POSTAL_CODE_PATTERN.test(values.postalCode)) {
          ctx.addIssue({
            code: 'custom',
            path: ['postalCode'],
            message: t('postalCodeInvalid'),
          });
        }
      }
    })
    .transform(toAddressInput);
};

/** A saved address as form values ("" for the fields its method doesn't use). */
export const toAddressFormFields = ({
  id: _id,
  ...address
}: SavedAddress): AddressFormFields => ({
  ...address,
  npPoint: address.npPoint ?? '',
  street: address.street ?? '',
  house: address.house ?? '',
  flat: address.flat ?? '',
  country: address.country ?? '',
  postalCode: address.postalCode ?? '',
  address: address.address ?? '',
});

export const ADDRESS_FORM_DEFAULTS: AddressFormFields = {
  region: 'ua',
  deliveryMethod: 'nova_poshta_branch',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
  npPoint: '',
  street: '',
  house: '',
  flat: '',
  country: '',
  postalCode: '',
  address: '',
  isDefault: false,
};

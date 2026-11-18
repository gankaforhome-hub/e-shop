import { type SavedAddress } from '../model/schema';

type AddressLineFields = Pick<
  SavedAddress,
  | 'region'
  | 'city'
  | 'npPoint'
  | 'street'
  | 'house'
  | 'flat'
  | 'country'
  | 'postalCode'
  | 'address'
>;

/** One-line summary of where the parcel goes, e.g. "Kyiv, Branch №12" or "Lviv, Shevchenka 5, 12". */
export function formatAddressLine(address: AddressLineFields): string {
  const parts =
    address.region === 'ua'
      ? [
          address.city,
          address.npPoint ??
            [address.street, address.house, address.flat]
              .filter(Boolean)
              .join(', '),
        ]
      : [address.country, address.city, address.address, address.postalCode];

  return parts.filter(Boolean).join(', ');
}

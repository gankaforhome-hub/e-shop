import { getAddresses } from '@/entities/address/server';
import { AddressBook } from '@/features/manage-addresses';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';

/** Saved delivery addresses of the signed-in customer, with the "Add address" form. */
export async function AddressesSection({ lang }: { lang: Locale }) {
  const [{ account }, addresses] = await Promise.all([
    getDictionary(['account'], lang),
    getAddresses(),
  ]);

  return <AddressBook addresses={addresses} dict={account} />;
}

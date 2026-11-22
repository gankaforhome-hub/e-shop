import { type ReactNode } from 'react';

import { getLocale, getTranslations } from 'next-intl/server';

import {
  getCustomerName,
  type AdminConsentEntry,
  type AdminCustomerDetail,
  type ConsentType,
  type CustomerAddress,
} from '@/entities/customer';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import { Badge } from './badge';

interface CustomerDetailProps {
  customer: AdminCustomerDetail;
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card aria-labelledby={id}>
      <Heading headingLevel="h2" variant="card" id={id}>
        {title}
      </Heading>
      {children}
    </Card>
  );
}

/** The current state of each consent type: the newest journal row. */
const currentConsents = (consents: AdminConsentEntry[]) => {
  const seen = new Set<ConsentType>();
  return consents.filter(({ type }) =>
    seen.has(type) ? false : (seen.add(type), true),
  );
};

const addressLines = (address: CustomerAddress) =>
  [
    address.city,
    address.npPoint,
    [address.street, address.house, address.flat].filter(Boolean).join(', '),
    address.address,
    [address.postalCode, address.country].filter(Boolean).join(' '),
  ].filter(Boolean);

/** Read-only card of one customer; the API audited this read. */
export async function CustomerDetail({ customer }: CustomerDetailProps) {
  const [t, locale] = await Promise.all([
    getTranslations('customers.detail'),
    getLocale(),
  ]);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const notSet = t('notSet');
  const google = customer.identities[0];

  const profile: [string, ReactNode][] = [
    [t('name'), getCustomerName(customer) ?? notSet],
    [t('email'), customer.email],
    [t('phone'), customer.phone ?? notSet],
    [
      t('birthDate'),
      customer.birthDate
        ? date.format(new Date(`${customer.birthDate}T00:00:00`))
        : notSet,
    ],
    [t('locale'), t(`locales.${customer.locale}`)],
    [
      t('password'),
      customer.hasPassword ? t('passwordSet') : t('passwordNone'),
    ],
    [
      t('google'),
      google
        ? t('googleLinked', { date: date.format(new Date(google.createdAt)) })
        : t('googleNone'),
    ],
    [t('created'), dateTime.format(new Date(customer.createdAt))],
    [t('updated'), dateTime.format(new Date(customer.updatedAt))],
  ];

  const head = 'px-3 py-2 text-left text-xs font-medium text-muted-foreground';
  const cell = 'px-3 py-2 align-top';

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section id="customer-profile" title={t('profile')}>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
          {profile.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words text-foreground-emphasis">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="customer-consents" title={t('consents')}>
        <ul className="flex flex-col gap-2 text-sm">
          {currentConsents(customer.consents).map(consent => (
            <li
              key={consent.type}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <span>{t(`consentTypes.${consent.type}`)}</span>
              <Badge tone={consent.granted ? 'success' : 'muted'}>
                {consent.granted ? t('granted') : t('withdrawn')}
                {consent.version ? ` · ${consent.version}` : ''}
              </Badge>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="customer-addresses" title={t('addresses')}>
        {customer.addresses.length === 0 ? (
          <Text size="sm" variant="muted">
            {t('addressesEmpty')}
          </Text>
        ) : (
          <ul className="flex flex-col gap-4">
            {customer.addresses.map(address => (
              <li
                key={address.id}
                className="flex flex-col gap-1 border-b border-border pb-4 text-sm last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground-emphasis">
                    {address.firstName} {address.lastName}
                  </span>
                  {address.isDefault ? (
                    <Badge tone="brand">{t('default')}</Badge>
                  ) : null}
                </div>
                <span className="text-muted-foreground">
                  {t(`methods.${address.deliveryMethod}`)} · {address.phone}
                </span>
                <span>{addressLines(address).join(', ')}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="customer-favorites" title={t('favorites')}>
        {customer.favorites.length === 0 ? (
          <Text size="sm" variant="muted">
            {t('favoritesEmpty')}
          </Text>
        ) : (
          <>
            <ul className="flex flex-wrap gap-2">
              {customer.favorites.map(({ sku }) => (
                <li
                  key={sku}
                  className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground-emphasis"
                >
                  {sku}
                </li>
              ))}
            </ul>
            <Text size="xs" variant="muted">
              {t('favoritesHint')}
            </Text>
          </>
        )}
      </Section>

      <div className="lg:col-span-2">
        <Section id="customer-consent-history" title={t('consentHistory')}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-xl border-collapse text-sm">
              <thead className="border-b border-border">
                <tr>
                  <th scope="col" className={head}>
                    {t('date')}
                  </th>
                  <th scope="col" className={head}>
                    {t('consents')}
                  </th>
                  <th scope="col" className={head}>
                    {t('source')}
                  </th>
                  <th scope="col" className={head}>
                    {t('version')}
                  </th>
                  <th scope="col" className={head}>
                    {t('ip')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {customer.consents.map(consent => (
                  <tr
                    key={`${consent.type}-${consent.createdAt}`}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className={`${cell} whitespace-nowrap tabular-nums`}>
                      {dateTime.format(new Date(consent.createdAt))}
                    </td>
                    <td className={cell}>
                      {t(`consentTypes.${consent.type}`)} —{' '}
                      {consent.granted ? t('granted') : t('withdrawn')}
                    </td>
                    <td className={cell}>
                      {t(`consentSources.${consent.source}`)}
                    </td>
                    <td className={cell}>{consent.version ?? '—'}</td>
                    <td className={`${cell} tabular-nums`}>
                      {consent.ip ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </div>
  );
}

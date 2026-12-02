import { getPaymentMethods } from '@/entities/payment-method/server';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { PaymentIcon } from '@/shared/ui/icon/payment-icon';
import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

import { ACCOUNT_GRID_CLASS } from './account-card';

/** Saved cards of the signed-in customer; an empty state until the API returns any. */
export async function PaymentMethodsSection({ lang }: { lang: Locale }) {
  const [{ account }, methods] = await Promise.all([
    getDictionary(['account'], lang),
    getPaymentMethods(),
  ]);

  if (methods.length === 0) {
    return (
      <EmptyState
        icon="credit-card"
        title={account.paymentMethods.emptyTitle}
        description={account.paymentMethods.emptyText}
      />
    );
  }

  return (
    <ul className={ACCOUNT_GRID_CLASS}>
      {methods.map(method => (
        <li key={method.id}>
          {/* Bank-card proportions (ISO/IEC 7810 ≈ 1.586) */}
          <Panel className="aspect-[1.586] justify-between">
            <div className="flex items-start justify-between gap-4">
              {method.brand === 'other' ? (
                <Icon
                  name="credit-card"
                  aria-hidden
                  className="text-icon size-7 stroke-[1.25]"
                />
              ) : (
                <PaymentIcon
                  name={method.brand}
                  aria-hidden
                  className="h-8 w-12"
                />
              )}
              {method.isDefault ? (
                <Text
                  as="span"
                  size="none"
                  className="bg-muted text-foreground rounded-full px-3 py-1 text-xs"
                >
                  {account.paymentMethods.default}
                </Text>
              ) : null}
            </div>
            <div className="flex items-end justify-between gap-4">
              <Text className="text-foreground-emphasis text-lg font-medium tabular-nums tracking-widest md:text-xl">
                •••• {method.last4}
              </Text>
              <Text size="small" variant="muted" className="tabular-nums">
                {account.paymentMethods.expires}{' '}
                {String(method.expMonth).padStart(2, '0')}/
                {String(method.expYear).slice(-2)}
              </Text>
            </div>
          </Panel>
        </li>
      ))}
    </ul>
  );
}

import { getLocale } from 'next-intl/server';

import { type Customer } from '@/entities/customer';
import { requireCustomer } from '@/entities/customer/server';
import { routes } from '@/shared/config/routes';
import { redirect } from '@/shared/i18n/navigation';
import { type AccountDict } from '@/shared/i18n/types';
import { Heading } from '@/shared/ui/heading';
import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

import { ResendVerificationButton, SignOutButton } from './account-actions';
import { PasswordSettings } from './password-settings';
import { ProfileForm } from './profile-form';
import { ProfileSettings } from './profile-settings';
import { toDisplayBirthDate } from '../lib/birth-date';

interface AccountOverviewProps {
  dict: AccountDict;
}

// The forms start from the stored profile
const toProfileValues = (customer: Customer) => ({
  firstName: customer.firstName ?? '',
  lastName: customer.lastName ?? '',
  phone: customer.phone ?? '',
  gender: customer.gender ?? undefined,
  birthDate: toDisplayBirthDate(customer.birthDate),
  marketingConsent: customer.marketingConsent,
});

/**
 * The signed-in customer: email (with the confirmation state) and the editable profile.
 * Without a session → sign in (`requireCustomer`); without both names (Google gave none) →
 * complete the profile. Reads cookies: render in `<Suspense>`.
 */
export async function AccountOverview({ dict }: AccountOverviewProps) {
  const customer = await requireCustomer();
  if (!customer.isProfileComplete) {
    return redirect({
      href: routes.accountComplete,
      locale: await getLocale(),
    });
  }

  const fullName = `${customer.firstName ?? ''} ${customer.lastName ?? ''}`;

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Panel
        aria-labelledby="account-greeting"
        className="sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Text as="span" size="eyebrow" variant="muted">
              {dict.account.greeting}
            </Text>
            <Heading
              id="account-greeting"
              headingLevel="h2"
              variant="document"
              tone="emphasis"
              className="break-words"
            >
              {fullName.trim()}
            </Heading>
          </div>
          <div className="flex flex-col gap-1">
            <Text as="span" className="break-all">
              {customer.email}
            </Text>
            <Text
              as="span"
              size="small"
              variant={customer.emailVerified ? 'success' : 'muted'}
            >
              {customer.emailVerified
                ? dict.account.verified
                : dict.account.notVerified}
            </Text>
            {customer.emailVerified ? null : (
              <ResendVerificationButton dict={dict} />
            )}
          </div>
        </div>
        <div className="shrink-0">
          <SignOutButton label={dict.account.signOut} />
        </div>
      </Panel>

      <Panel aria-labelledby="account-profile">
        <ProfileSettings
          dict={dict}
          values={toProfileValues(customer)}
          headingId="account-profile"
        />
      </Panel>

      <Panel aria-labelledby="account-password">
        <PasswordSettings
          dict={dict}
          hasPassword={customer.hasPassword}
          headingId="account-password"
        />
      </Panel>
    </div>
  );
}

/** One-time step after a Google sign-in without a full name; prefilled with what Google gave. */
export async function CompleteProfile({ dict }: AccountOverviewProps) {
  const customer = await requireCustomer();
  if (customer.isProfileComplete) {
    return redirect({ href: routes.account, locale: await getLocale() });
  }

  return (
    <ProfileForm
      dict={dict}
      mode="complete"
      defaultValues={toProfileValues(customer)}
    />
  );
}

/** Same height as the overview, while the session is read. */
export function AccountOverviewSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6 md:gap-8" aria-hidden>
      <div className="bg-muted h-48 rounded-sm sm:h-40" />
      <div className="bg-muted h-96 rounded-sm sm:h-60" />
      <div className="bg-muted h-44 rounded-sm sm:h-32" />
    </div>
  );
}

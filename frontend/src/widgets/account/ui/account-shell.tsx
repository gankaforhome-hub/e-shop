import { type ReactNode, Suspense } from 'react';

import { getAccountNavConfig } from '@/features/navigation';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { Breadcrumbs } from '@/shared/ui/breadcrumbs';
import { Container } from '@/shared/ui/container';
import { Heading } from '@/shared/ui/heading';
import { Section } from '@/shared/ui/section';
import { Skeleton } from '@/shared/ui/skeleton';

import { AccountGuard } from './account-guard';
import { AccountNav } from './account-nav';
import { AccountPageLayout } from './account-page-layout';

interface AccountShellProps {
  lang: Locale;
  /** `id` of the section being shown (see `getAccountNavConfig`). */
  currentId: string;
  children: ReactNode;
}

/**
 * Frame of every account page: breadcrumbs, the section nav and a hidden h1
 * naming the section. The page streams its own content into `children`.
 */
export async function AccountShell({
  lang,
  currentId,
  children,
}: AccountShellProps) {
  const { account } = await getDictionary(['account'], lang);
  const items = getAccountNavConfig(account.nav);
  const current = items.find(item => item.id === currentId);
  const isProfile = currentId === 'profile';

  return (
    <>
      <Breadcrumbs
        items={
          isProfile
            ? []
            : [{ label: account.account.title, href: routes.account }]
        }
        lastItemTitle={isProfile ? account.account.title : current?.label}
      />
      <Section spacing="standard" flush="top">
        <Container>
          <AccountPageLayout
            nav={
              <AccountNav
                items={items}
                currentId={currentId}
                labels={{
                  nav: account.nav.label,
                  currentPage: account.nav.currentPage,
                }}
              />
            }
          >
            <div className="flex flex-col gap-6 md:gap-8">
              <Heading headingLevel="h1" visibility="hidden">
                {current?.label}
              </Heading>
              <Suspense fallback={<Skeleton className="h-64 rounded-sm" />}>
                <AccountGuard returnTo={current?.href}>{children}</AccountGuard>
              </Suspense>
            </div>
          </AccountPageLayout>
        </Container>
      </Section>
    </>
  );
}

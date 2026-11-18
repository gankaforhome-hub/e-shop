import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { AuthModal, SignInForm } from '@/features/auth';
import { AuthModalGate, isGoogleSignInEnabled } from '@/features/auth/server';
import { apiRoutes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';

interface SignInModalProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** `/sign-in` opened by a client navigation (e.g. a guest's heart click): over the current page. */
export default async function SignInModal({
  params,
  searchParams,
}: SignInModalProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const { account } = await getDictionary(['account'], lang);

  return (
    // A modal only for a guest's heart; any other intercepted visit reloads as the page
    <Suspense fallback={null}>
      <AuthModalGate searchParams={searchParams}>
        <AuthModal closeLabel={account.dialog.close}>
          <SignInForm
            inDialog
            dict={account}
            googleHref={
              isGoogleSignInEnabled()
                ? `${apiRoutes.googleStart}?lang=${lang}`
                : undefined
            }
          />
        </AuthModal>
      </AuthModalGate>
    </Suspense>
  );
}

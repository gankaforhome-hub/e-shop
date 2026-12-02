import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { AuthModal } from '@/features/auth';
import { AuthModalGate, isGoogleSignInEnabled } from '@/features/auth/server';
import { SignUpForm } from '@/features/auth/sign-up';
import { apiRoutes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';

interface SignUpModalProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** `/sign-up` opened by a client navigation (e.g. a guest's heart click): over the current page. */
export default async function SignUpModal({
  params,
  searchParams,
}: SignUpModalProps) {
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
          <SignUpForm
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

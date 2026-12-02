import { Suspense } from 'react';

import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import {
  isGoogleSignInEnabled,
  SignedInRedirect,
} from '@/features/auth/server';
import { SignUpForm } from '@/features/auth/sign-up';
import { apiRoutes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { Container } from '@/shared/ui/container';
import { Section } from '@/shared/ui/section';

interface SignUpPageProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: SignUpPageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    return {};
  }

  const { account } = await getDictionary(['account'], lang);

  // Account and auth screens are never indexed (AGENTS.md §9)
  return {
    title: account.signUp.title,
    robots: { index: false, follow: true },
  };
}

export default async function SignUpPage({
  params,
  searchParams,
}: SignUpPageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const { account } = await getDictionary(['account'], lang);

  return (
    <Section spacing="compact">
      {/* Already signed in → `?next=` or the account page; the form itself stays static */}
      <Suspense fallback={null}>
        <SignedInRedirect searchParams={searchParams} />
      </Suspense>
      <Container>
        <SignUpForm
          dict={account}
          googleHref={
            isGoogleSignInEnabled()
              ? `${apiRoutes.googleStart}?lang=${lang}`
              : undefined
          }
        />
      </Container>
    </Section>
  );
}

import { type ReactNode } from 'react';

import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { NextIntlClientProvider } from 'next-intl';

import { CookieBanner } from '@/features/cookie-consent';
import { buildInfoNav } from '@/features/navigation';
import { noto, notoHryvnia, playfair } from '@/shared/config';
import { routes } from '@/shared/config/routes';
import { pickClientMessages } from '@/shared/i18n/client-messages';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { getMetadata, type IGetMetadataProps } from '@/shared/i18n/get-metada';
import { getLocaleDirection, isValidLocale } from '@/shared/i18n/helpers';
import { buildMetadata } from '@/shared/i18n/helpers/build-metadata';
import { locales } from '@/shared/i18n/routing';
import { parseCommonDictionary } from '@/shared/i18n/schemas/common.schema';
import { ToasterProvider } from '@/shared/providers/toaster';
import '@/shared/styles/global.css';
import { Footer } from '@/widgets/layout/footer';
import { Header } from '@/widgets/layout/header';

export async function generateMetadata({
  params,
}: IGetMetadataProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    return {};
  }

  const meta = await getMetadata('layout', lang);

  return buildMetadata({ meta, lang, path: routes.home, isLayout: true });
}

export function generateStaticParams() {
  return locales.map(lang => ({ lang }));
}

interface ILocaleLayoutProps {
  children: ReactNode;
  /** `@auth`: sign-in / sign-up modal over the current page (intercepted on client navigation) */
  auth: ReactNode;
  params: Promise<{ lang: string }>;
}

export default async function LocaleLayout({
  children,
  auth,
  params,
}: ILocaleLayoutProps) {
  const { lang } = await params;

  if (!isValidLocale(lang)) {
    notFound();
  }
  const dir = getLocaleDirection(lang);
  const { common } = await getDictionary(['common'], lang);
  const infoNav = buildInfoNav(parseCommonDictionary(common).navigation);

  return (
    <html lang={lang} dir={dir}>
      <body
        className={`${noto.variable} ${notoHryvnia.variable} ${playfair.variable} flex min-h-screen w-full flex-col antialiased`}
      >
        <NextIntlClientProvider messages={pickClientMessages(common)}>
          <ToasterProvider />
          <Header lang={lang} infoNav={infoNav} />
          <main className="flex-1">{children}</main>
          {auth}
          <Footer lang={lang} />
          <CookieBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

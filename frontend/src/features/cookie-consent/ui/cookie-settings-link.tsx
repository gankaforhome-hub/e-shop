'use client';

import { useTranslations } from 'next-intl';

import { openConsentSettings } from '@/shared/lib/consent';
import { Button } from '@/shared/ui/button';

/** Footer entry that reopens the cookie settings at any time. */
export function CookieSettingsLink() {
  const t = useTranslations('common.cookieConsent');

  return (
    <Button
      variant="link"
      // /85: 4.8:1 on the footer grey (the inherited /70 is 3.4:1, fails AA)
      className="text-foreground/85 h-auto p-0 font-normal"
      onClick={openConsentSettings}
    >
      {t('footerLink')}
    </Button>
  );
}

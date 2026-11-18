'use client';

import { useState, useTransition } from 'react';

import { routes } from '@/shared/config/routes';
import { type AccountDict } from '@/shared/i18n/types';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';

import { AuthPanel } from './auth-panel';
import { verifyEmailAction } from '../api/auth-actions';
import { type AccountErrorKey } from '../model/auth.schema';
import { useLinkToken } from '../model/use-link-token';

interface VerifyEmailNoticeProps {
  dict: AccountDict;
}

/**
 * Landing of the welcome email. The customer confirms with a button: no effect firing on load,
 * and a mail scanner opening the link confirms nothing. The token sits in the fragment, which
 * the server never receives, so the click hands it to the Server Action.
 */
export function VerifyEmailNotice({ dict }: VerifyEmailNoticeProps) {
  const token = useLinkToken();
  const [status, setStatus] = useState<'done' | AccountErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();

  const error =
    token === '' ? 'invalidToken' : status === 'done' ? null : status;

  if (error) {
    return (
      <AuthPanel
        title={dict.verifyEmail.title}
        description={dict.errors[error]}
      >
        <Button asChild className="self-start">
          <AppLink href={routes.account}>{dict.verifyEmail.toAccount}</AppLink>
        </Button>
      </AuthPanel>
    );
  }

  if (status === 'done') {
    return (
      <AuthPanel
        title={dict.verifyEmail.doneTitle}
        description={dict.verifyEmail.doneText}
      >
        <Button asChild className="self-start">
          <AppLink href={routes.account}>{dict.verifyEmail.toAccount}</AppLink>
        </Button>
      </AuthPanel>
    );
  }

  const confirm = () =>
    startTransition(async () => {
      const result = await verifyEmailAction(token ?? '');
      setStatus(result.ok ? 'done' : result.error);
    });

  return (
    <AuthPanel
      title={dict.verifyEmail.title}
      description={dict.verifyEmail.confirmText}
    >
      {/* `token` is null until hydration: the button waits for the fragment */}
      <Button
        className="self-start"
        disabled={token === null || isPending}
        onClick={confirm}
      >
        {dict.verifyEmail.confirm}
      </Button>
    </AuthPanel>
  );
}

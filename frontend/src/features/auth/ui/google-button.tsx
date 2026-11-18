'use client';

import { type AccountDict } from '@/shared/i18n/types';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';

import { getReturnQuery } from '../model/return-target';

interface GoogleButtonProps {
  /** `/api/auth/google/start?lang=…`; no button while Google sign-in is not configured */
  href: string | undefined;
  dict: AccountDict;
}

/**
 * "Continue with Google": a full navigation to the start route handler (not a page, so a plain
 * anchor). The API merges it with the account of the same email. `?next=` / `?favorite=` of
 * the current step go along, so Google returns the customer where they started.
 */
export function GoogleButton({ href, dict }: GoogleButtonProps) {
  if (!href) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <Button asChild variant="outline">
        <a
          href={href}
          onClick={event => {
            const query = getReturnQuery();
            if (query) {
              event.currentTarget.href = `${href}&${query.slice(1)}`;
            }
          }}
        >
          {dict.google.button}
        </a>
      </Button>
      {/* The Google path records the terms acceptance on a new account */}
      <Text size="small" variant="muted">
        {dict.google.notice}
      </Text>
      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" aria-hidden />
        <Text as="span" size="small" variant="muted">
          {dict.google.or}
        </Text>
        <span className="bg-border h-px flex-1" aria-hidden />
      </div>
    </div>
  );
}

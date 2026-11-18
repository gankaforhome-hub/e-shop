'use client';

import { type MouseEvent, type ReactNode } from 'react';

import { useLocale } from 'next-intl';

import { type routes } from '@/shared/config/routes';
import { getPathname, useRouter } from '@/shared/i18n/navigation';
import { AppLink } from '@/shared/ui/app-link';

import { getReturnQuery } from '../model/return-target';

interface AuthSwitchLinkProps {
  href: typeof routes.signIn | typeof routes.signUp;
  /** Inside the auth modal: swap the modal content; on the full page: open the other page */
  inDialog: boolean;
  className?: string;
  children: ReactNode;
}

const isModifiedClick = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Every in-flow link to sign-in / sign-up ("Create an account", "Sign in", "Back to sign in"):
 * keeps `?next=` and `?favorite=` of the current step and replaces it in the history, so "Back"
 * or closing the modal leaves the auth flow at once. Outside the modal it is a document load:
 * a client navigation would be intercepted and open the modal over an auth page. The modal is
 * only for actions on shop pages (heart, account icons); auth pages always lead to pages.
 */
export function AuthSwitchLink({
  href,
  inDialog,
  className,
  children,
}: AuthSwitchLinkProps) {
  const router = useRouter();
  const locale = useLocale();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isModifiedClick(event)) {
      return;
    }
    event.preventDefault();
    const query = getReturnQuery();
    if (inDialog) {
      router.replace(`${href}${query}`, { scroll: false });
    } else {
      window.location.replace(`${getPathname({ href, locale })}${query}`);
    }
  };

  return (
    <AppLink href={href} className={className} onClick={onClick}>
      {children}
    </AppLink>
  );
}

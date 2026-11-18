import { type ReactNode } from 'react';

import 'server-only';

import { OpenAsPage } from './open-as-page';
import { pendingFavoriteSchema } from '../model/auth.schema';

interface AuthModalGateProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  /** The modal (`AuthModal` + form) */
  children: ReactNode;
}

/**
 * One rule for when sign-in / sign-up is a modal: only for an action on a shop page, i.e. a
 * guest's heart (`?favorite=`); the customer closes it and carries on. Everything else (account
 * icon, links from auth pages) is the full page. Reads `searchParams`: render in `<Suspense>`.
 */
export async function AuthModalGate({
  searchParams,
  children,
}: AuthModalGateProps) {
  const { favorite } = await searchParams;
  return pendingFavoriteSchema.safeParse(favorite).success ? (
    children
  ) : (
    <OpenAsPage />
  );
}

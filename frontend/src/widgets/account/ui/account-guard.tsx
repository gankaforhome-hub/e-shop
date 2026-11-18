import { type ReactNode } from 'react';

import { requireCustomer } from '@/entities/customer/server';

interface AccountGuardProps {
  /** The page a guest returns to after signing in. */
  returnTo?: string | undefined;
  children: ReactNode;
}

/**
 * Route protection of every `/account/*` page: guests are redirected to sign-in
 * (`requireCustomer`). Reads cookies: render in `<Suspense>`.
 */
export async function AccountGuard({ returnTo, children }: AccountGuardProps) {
  await requireCustomer(returnTo);
  return children;
}

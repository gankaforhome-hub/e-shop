'use client';

import { useOptimistic, useTransition } from 'react';

import { routes } from '@/shared/config/routes';
import { usePathname, useRouter } from '@/shared/i18n/navigation';

import { toggleFavorite } from '../api';

type UseFavoriteParams = {
  variantId: string;
  initialValue: boolean;
};

/**
 * Optimistic favorite toggle of one SKU. The action re-renders the route with the confirmed
 * `initialValue`; on failure the optimistic value reverts when the transition ends. A guest gets
 * the sign-in modal over this page (intercepted `/sign-in`); after signing in or up the SKU is
 * saved (`?favorite=`) and this page reopens (`?next=`). Closing the modal just goes back.
 */
export function useFavorite({ variantId, initialValue }: UseFavoriteParams) {
  const router = useRouter();
  const pathname = usePathname();
  const [isFavorite, setOptimisticFavorite] = useOptimistic(initialValue);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      const next = !isFavorite;
      setOptimisticFavorite(next);
      const result = await toggleFavorite(variantId, next).catch(() => null);
      if (result?.ok === false && result.reason === 'unauthenticated') {
        router.push(
          routes.signInReturn(
            `${pathname}${window.location.search}`,
            variantId,
          ),
          { scroll: false },
        );
      }
    });
  };

  return { isFavorite, isPending, toggle };
}

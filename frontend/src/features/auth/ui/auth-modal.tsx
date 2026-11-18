'use client';

import { type ReactNode } from 'react';

import { useRouter } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';

interface AuthModalProps {
  closeLabel: string;
  /** A form rendered with `inDialog` (its `AuthPanel` gives the dialog its title) */
  children: ReactNode;
}

/**
 * Sign-in / sign-up in a centered modal over the current page (intercepted `/sign-in`, `/sign-up`, see
 * `app/[lang]/@auth`). Closing goes one step back in the history: the URL returns to the page
 * underneath and the customer carries on. A reload of the URL shows the full page instead.
 */
export function AuthModal({ closeLabel, children }: AuthModalProps) {
  const router = useRouter();

  return (
    <Dialog
      defaultOpen
      onOpenChange={open => {
        if (!open) {
          router.back();
        }
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="p-6 sm:max-w-lg md:p-8"
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label={closeLabel}
          className="absolute right-2 top-2"
          onClick={() => router.back()}
        >
          <Icon name="close" className="text-icon size-4" aria-hidden="true" />
        </Button>
        {children}
      </DialogContent>
    </Dialog>
  );
}

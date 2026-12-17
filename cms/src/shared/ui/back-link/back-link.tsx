import { type ReactNode } from 'react';

import { AppLink, type AppLinkProps } from '@/shared/ui/app-link';
import { Icon } from '@/shared/ui/icon';

interface BackLinkProps {
  /** The list the page belongs to */
  href: AppLinkProps['href'];
  children: ReactNode;
}

/** "← All products": the quiet link above an editor or detail page back to its list. */
export function BackLink({ href, children }: BackLinkProps) {
  return (
    <AppLink
      href={href}
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
    >
      <Icon name="arrow-left" />
      {children}
    </AppLink>
  );
}

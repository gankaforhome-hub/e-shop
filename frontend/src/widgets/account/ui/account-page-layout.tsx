import { type ReactNode } from 'react';

import { Skeleton } from '@/shared/ui/skeleton';

interface AccountPageLayoutProps {
  nav: ReactNode;
  children: ReactNode;
}

/**
 * Nav + content, like the info pages: a fixed sidebar track on `lg+`, stacked
 * below with the dropdown on top. Each route remounts the content column only
 * (it fades in), the sidebar stays still.
 */
export function AccountPageLayout({ nav, children }: AccountPageLayoutProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-16">
      <aside className="duration-(--dur-slow) ease-subtle lg:sticky lg:top-[calc(var(--h-header-desktop-current)+1.5rem)] lg:self-start lg:transition-[top]">
        {nav}
      </aside>
      <div className="motion-safe:animate-page-enter min-w-0">{children}</div>
    </div>
  );
}

/** Mirrors `AccountNav`: dropdown trigger below `lg`, link column on `lg+`. */
export function AccountNavSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="border-border h-15.5 rounded-sm border lg:hidden" />
      <div className="max-lg:hidden lg:flex lg:flex-col lg:gap-4">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-32 last:w-24" />
        ))}
      </div>
    </div>
  );
}

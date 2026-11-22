import { type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';

interface BadgeProps {
  tone: 'success' | 'brand' | 'muted';
  children: ReactNode;
}

/** Small status label of a customer row or card. */
export function Badge({ tone, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs whitespace-nowrap',
        tone === 'success' && 'bg-brand-subtle text-foreground-emphasis',
        tone === 'brand' && 'bg-brand-subtle text-brand',
        tone === 'muted' && 'bg-muted text-muted-foreground',
      )}
    >
      {children}
    </span>
  );
}

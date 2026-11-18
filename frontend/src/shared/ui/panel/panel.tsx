import { type ComponentPropsWithoutRef } from 'react';

import { cn } from '@/shared/lib/utils';

/** Bordered white surface for a block of content: hairline border, crisp corners, roomy padding. */
export function Panel({
  className,
  ...props
}: ComponentPropsWithoutRef<'section'>) {
  return (
    <section
      className={cn(
        'border-border bg-background shadow-xs flex flex-col gap-6 rounded-sm border p-6 md:p-8',
        className,
      )}
      {...props}
    />
  );
}

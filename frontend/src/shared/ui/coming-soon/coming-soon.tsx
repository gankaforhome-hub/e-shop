import { type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

interface ComingSoonProps {
  title: string;
  description: string;
  /** The way on, e.g. a `Button` with an `AppLink`. */
  action?: ReactNode;
  /** Layout only. */
  className?: string;
}

/**
 * "Coming soon" block of a listing page whose data is empty (nothing published
 * yet, or the API is down): section title, a short note and one action.
 */
export function ComingSoon({
  title,
  description,
  action,
  className,
}: ComingSoonProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-6 py-12 text-center md:gap-8 md:py-16',
        className,
      )}
    >
      <div className="flex max-w-2xl flex-col items-center gap-3 md:gap-4">
        <Heading headingLevel="h2" variant="section" className="text-balance">
          {title}
        </Heading>
        <Text as="p" className="max-w-xl text-balance">
          {description}
        </Text>
      </div>
      {action}
    </div>
  );
}

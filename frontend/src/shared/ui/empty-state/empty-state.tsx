import { type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';
import { type IconName } from '@/shared/types';
import { Icon } from '@/shared/ui/icon';
import { Text } from '@/shared/ui/text';

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Line icon shown in a soft circle above the title. */
  icon?: IconName;
  /** Optional action, e.g. a button or link. */
  children?: ReactNode;
  /** Layout only. */
  className?: string;
}

/** Centered "nothing here yet" block with an optional icon and action. */
export function EmptyState({
  title,
  description,
  icon,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'border-border bg-muted/40 flex flex-col items-center gap-6 rounded-sm border px-6 py-14 text-center md:py-20',
        className,
      )}
    >
      {icon ? (
        <span className="border-border bg-background text-icon flex size-14 items-center justify-center rounded-full border">
          <Icon name={icon} aria-hidden className="size-6 stroke-[1.25]" />
        </span>
      ) : null}
      <div className="flex max-w-md flex-col gap-2">
        <Text className="text-foreground-emphasis text-lg font-medium">
          {title}
        </Text>
        {description ? (
          <Text size="small" variant="muted">
            {description}
          </Text>
        ) : null}
      </div>
      {children}
    </div>
  );
}

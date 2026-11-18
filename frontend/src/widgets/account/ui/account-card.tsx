import { type ReactNode } from 'react';

import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

/** Two columns from `sm`: balanced, near-square tiles. */
export const ACCOUNT_GRID_CLASS = 'grid gap-4 sm:grid-cols-2 md:gap-6';

interface AccountCardProps {
  /** Small uppercase caption, e.g. "Order". */
  eyebrow: string;
  title: ReactNode;
  /** Muted line under the title, e.g. the date. */
  meta?: ReactNode;
  /** Top-right status chip. */
  status?: string;
  /** Bottom row separated by a hairline, e.g. the total. */
  footer?: ReactNode;
}

/** Order / return tile of the account area. */
export function AccountCard({
  eyebrow,
  title,
  meta,
  status,
  footer,
}: AccountCardProps) {
  return (
    <Panel className="h-full min-h-48 justify-between">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <Text
            as="span"
            size="eyebrow"
            variant="muted"
            className="uppercase tracking-widest"
          >
            {eyebrow}
          </Text>
          {status ? (
            <Text
              as="span"
              size="none"
              className="bg-muted text-foreground shrink-0 rounded-full px-3 py-1 text-xs"
            >
              {status}
            </Text>
          ) : null}
        </div>
        <Text className="text-foreground-emphasis text-lg font-medium md:text-xl">
          {title}
        </Text>
        {meta ? (
          <Text size="small" variant="muted">
            {meta}
          </Text>
        ) : null}
      </div>
      {footer ? (
        <div className="border-border flex items-center justify-between gap-4 border-t pt-4">
          {footer}
        </div>
      ) : null}
    </Panel>
  );
}

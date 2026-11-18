import { type ReactNode } from 'react';

import { Heading } from '@/shared/ui/heading';
import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

interface AuthPanelProps {
  title: string;
  description?: string | undefined;
  children: ReactNode;
}

/**
 * Centered card shared by the sign-in, sign-up and reset screens; below `sm` it drops the
 * frame, so the form gets the full phone width.
 */
export function AuthPanel({ title, description, children }: AuthPanelProps) {
  return (
    <Panel className="mx-auto w-full max-w-lg gap-6 max-sm:border-0 max-sm:p-0 max-sm:shadow-none">
      <div className="flex flex-col gap-2">
        <Heading headingLevel="h1" variant="document" tone="emphasis">
          {title}
        </Heading>
        {description ? (
          <Text size="small" variant="muted">
            {description}
          </Text>
        ) : null}
      </div>
      {children}
    </Panel>
  );
}

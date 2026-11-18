import { type ReactNode } from 'react';

import { DialogTitle } from '@/shared/ui/dialog';
import { Heading } from '@/shared/ui/heading';
import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

interface AuthPanelProps {
  title: string;
  description?: string | undefined;
  /** Inside `AuthModal`: no card frame, and the title (an `h2`) names the dialog */
  inDialog?: boolean;
  children: ReactNode;
}

/**
 * Centered card shared by the sign-in, sign-up and reset screens; below `sm` it drops the
 * frame, so the form gets the full phone width. In the modal it is a plain column.
 */
export function AuthPanel({
  title,
  description,
  inDialog = false,
  children,
}: AuthPanelProps) {
  const heading = (
    <Heading
      headingLevel={inDialog ? 'h2' : 'h1'}
      variant="document"
      tone="emphasis"
    >
      {title}
    </Heading>
  );

  return (
    <Panel
      className={
        inDialog
          ? 'w-full gap-6 border-0 p-0 shadow-none'
          : 'mx-auto w-full max-w-lg gap-6 max-sm:border-0 max-sm:p-0 max-sm:shadow-none'
      }
    >
      <div className="flex flex-col gap-2">
        {inDialog ? <DialogTitle asChild>{heading}</DialogTitle> : heading}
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

'use client';

import { useState, type ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

import { Input } from './input';

export interface PasswordInputProps extends Omit<
  ComponentProps<'input'>,
  'type'
> {
  /** Accessible names of the toggle button */
  showLabel: string;
  hideLabel: string;
}

/** Password field with a "show / hide" button. */
export function PasswordInput({
  showLabel,
  hideLabel,
  className,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        type={isVisible ? 'text' : 'password'}
        className={cn('pr-10', className)}
        {...props}
      />
      <button
        type="button"
        aria-label={isVisible ? hideLabel : showLabel}
        aria-pressed={isVisible}
        onClick={() => setIsVisible(visible => !visible)}
        className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon name={isVisible ? 'eye-off' : 'eye'} />
      </button>
    </div>
  );
}

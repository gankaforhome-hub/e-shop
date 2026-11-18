'use client';

import { useState } from 'react';

import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

import { Input, type InputProps } from './input';

export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  /** Accessible names of the toggle button */
  showLabel: string;
  hideLabel: string;
}

/** Password field with a "show / hide" button, so one field is enough (no "repeat the password"). */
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
        className={cn('pr-12', className)}
        {...props}
      />
      <button
        type="button"
        aria-label={isVisible ? hideLabel : showLabel}
        aria-pressed={isVisible}
        onClick={() => setIsVisible(visible => !visible)}
        className="text-foreground/60 hover:text-foreground-emphasis focus-visible:ring-ring duration-(--dur-fast) size-9.5 absolute right-1.5 top-1.5 inline-flex items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2"
      >
        <Icon name={isVisible ? 'eye-off' : 'eye'} size={20} />
      </button>
    </div>
  );
}

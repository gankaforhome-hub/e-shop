import { type ComponentProps } from 'react';

import { Input, PasswordInput } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Text } from '@/shared/ui/text';

interface AuthFieldProps extends ComponentProps<typeof Input> {
  id: string;
  label: string;
  error?: string;
  /** Renders a password field with a "show / hide" button */
  passwordToggle?: { show: string; hide: string };
}

export function AuthField({
  id,
  label,
  error,
  passwordToggle,
  ...props
}: AuthFieldProps) {
  const errorId = `${id}-error`;
  const inputProps = {
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? errorId : undefined,
    ...props,
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {passwordToggle ? (
        <PasswordInput
          {...inputProps}
          showLabel={passwordToggle.show}
          hideLabel={passwordToggle.hide}
        />
      ) : (
        <Input {...inputProps} />
      )}
      {error ? (
        <Text id={errorId} size="xs" variant="destructive">
          {error}
        </Text>
      ) : null}
    </div>
  );
}

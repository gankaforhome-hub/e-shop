'use client';

import { useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { routes } from '@/shared/config/routes';
import { type AccountDict } from '@/shared/i18n/types';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Heading } from '@/shared/ui/heading';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Text } from '@/shared/ui/text';

import { changePasswordAction } from '../api/auth-actions';
import {
  changePasswordSchema,
  type AccountErrorKey,
  type ChangePasswordInput,
} from '../model/auth.schema';

interface PasswordSettingsProps {
  dict: AccountDict;
  /** false: Google-only account, it sets a password via the "forgot password" email */
  hasPassword: boolean;
  /** `id` of the heading, for the surrounding `aria-labelledby` */
  headingId: string;
}

const EMPTY: ChangePasswordInput = {
  currentPassword: '',
  password: '',
  passwordRepeat: '',
};

/**
 * Password block of the account page. The form stays hidden until the customer asks for it;
 * "Cancel" and a successful change fold it back. This session stays, the others end.
 */
export function PasswordSettings({
  dict,
  hasPassword,
  headingId,
}: PasswordSettingsProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [serverError, setServerError] = useState<AccountErrorKey | null>(null);
  const [isDone, setIsDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: EMPTY,
  });

  const fieldError = (message?: string) =>
    message ? dict.errors[message as AccountErrorKey] : undefined;

  const open = () => {
    setIsDone(false);
    setIsOpen(true);
  };

  const close = () => {
    reset(EMPTY);
    setServerError(null);
    setIsOpen(false);
  };

  const onSubmit = handleSubmit(async values => {
    setServerError(null);
    const result = await changePasswordAction(values);
    if (result.ok) {
      close();
      setIsDone(true);
    } else {
      setServerError(result.error);
    }
  });

  const description = !hasPassword
    ? dict.changePassword.googleOnly
    : isOpen
      ? dict.changePassword.description
      : dict.changePassword.hint;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="flex flex-col gap-2">
          <Heading id={headingId} headingLevel="h2" variant="subsection">
            {dict.changePassword.title}
          </Heading>
          <Text size="small" variant="muted">
            {description}
          </Text>
          {isDone ? (
            <Text role="status" size="small" variant="success">
              {dict.changePassword.done}
            </Text>
          ) : null}
        </div>
        {!hasPassword ? (
          <Button asChild variant="outline" className="shrink-0">
            <AppLink href={routes.forgotPassword}>
              {dict.changePassword.setPassword}
            </AppLink>
          </Button>
        ) : isOpen ? null : (
          <Button variant="outline" className="shrink-0" onClick={open}>
            {dict.changePassword.open}
          </Button>
        )}
      </div>

      {hasPassword && isOpen ? (
        <form
          method="post"
          onSubmit={onSubmit}
          noValidate
          className="motion-safe:animate-page-enter flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-current`}>
              {dict.changePassword.current}
            </Label>
            <Input
              id={`${id}-current`}
              type="password"
              autoComplete="current-password"
              // Opened on purpose by the customer: start typing right away
              autoFocus
              error={fieldError(errors.currentPassword?.message)}
              {...register('currentPassword')}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-new`}>{dict.fields.newPassword}</Label>
              <Input
                id={`${id}-new`}
                type="password"
                autoComplete="new-password"
                error={fieldError(errors.password?.message)}
                {...register('password')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-repeat`}>
                {dict.fields.passwordRepeat}
              </Label>
              <Input
                id={`${id}-repeat`}
                type="password"
                autoComplete="new-password"
                error={fieldError(errors.passwordRepeat?.message)}
                {...register('passwordRepeat')}
              />
            </div>
          </div>
          {serverError ? (
            <Text role="alert" size="small" variant="error">
              {dict.errors[serverError]}
            </Text>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" disabled={isSubmitting}>
              {dict.changePassword.submit}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={close}
            >
              {dict.changePassword.cancel}
            </Button>
          </div>
        </form>
      ) : null}
    </>
  );
}

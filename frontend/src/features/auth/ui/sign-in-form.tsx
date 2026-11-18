'use client';

import { useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { routes } from '@/shared/config/routes';
import { useRouter } from '@/shared/i18n/navigation';
import { type AccountDict } from '@/shared/i18n/types';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Input, PasswordInput } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Text } from '@/shared/ui/text';

import { AuthPanel } from './auth-panel';
import { AuthSwitchLink } from './auth-switch-link';
import { GoogleButton } from './google-button';
import { signInAction } from '../api/auth-actions';
import {
  signInSchema,
  type AccountErrorKey,
  type SignInInput,
} from '../model/auth.schema';
import { readReturnTarget } from '../model/return-target';

interface SignInFormProps {
  dict: AccountDict;
  /** Start URL of Google sign-in; undefined while it is not configured */
  googleHref?: string | undefined;
  /** Stay on the current page after signing in (the email confirmation needs the session) */
  stay?: boolean;
  /** Rendered inside `AuthModal` */
  inDialog?: boolean;
}

export function SignInForm({
  dict,
  googleHref,
  stay = false,
  inDialog = false,
}: SignInFormProps) {
  const id = useId();
  const router = useRouter();
  const [serverError, setServerError] = useState<AccountErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
  });

  const fieldError = (message?: string) =>
    message ? dict.errors[message as AccountErrorKey] : undefined;

  const onSubmit = handleSubmit(async values => {
    setServerError(null);
    // On success the action saves `?favorite=` and redirects to `?next=` (both checked on the
    // server) or the account page, or with `stay` returns ok. Read on submit: the page stays static
    const result = await signInAction(values, {
      stay,
      ...(stay ? {} : readReturnTarget()),
    });
    if (!result.ok) {
      setServerError(result.error);
    } else if (stay) {
      router.refresh();
    }
  });

  return (
    <AuthPanel
      inDialog={inDialog}
      title={dict.signIn.title}
      description={
        // The modal opens only for a guest's heart (`AuthModalGate`)
        stay
          ? dict.verifyEmail.signInFirst
          : inDialog
            ? dict.signIn.favoriteDescription
            : dict.signIn.description
      }
    >
      <GoogleButton href={googleHref} dict={dict} />
      <form
        method="post"
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-email`}>{dict.fields.email}</Label>
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            inputMode="email"
            error={fieldError(errors.email?.message)}
            {...register('email')}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-password`}>{dict.fields.password}</Label>
          <PasswordInput
            id={`${id}-password`}
            autoComplete="current-password"
            showLabel={dict.fields.showPassword}
            hideLabel={dict.fields.hidePassword}
            error={fieldError(errors.password?.message)}
            {...register('password')}
          />
          {/* Under the field: Tab goes email → password → this link → submit */}
          <Text as="span" size="small" className="self-end">
            <AppLink
              href={routes.forgotPassword}
              className="hover:text-foreground-emphasis underline underline-offset-4"
            >
              {dict.signIn.forgotPassword}
            </AppLink>
          </Text>
        </div>
        {serverError ? (
          <Text role="alert" size="small" variant="error">
            {dict.errors[serverError]}
          </Text>
        ) : null}
        <Button type="submit" disabled={isSubmitting} className="mt-2">
          {dict.signIn.submit}
        </Button>
      </form>
      <Text
        size="small"
        variant="muted"
        className="border-border border-t pt-6 text-center"
      >
        {dict.signIn.noAccount}{' '}
        <AuthSwitchLink
          href={routes.signUp}
          inDialog={inDialog}
          className="text-foreground hover:text-foreground-emphasis underline underline-offset-4"
        >
          {dict.signIn.toSignUp}
        </AuthSwitchLink>
      </Text>
    </AuthPanel>
  );
}

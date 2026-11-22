'use client';

import { useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, FormProvider, useForm } from 'react-hook-form';

import { routes } from '@/shared/config/routes';
import { useRouter } from '@/shared/i18n/navigation';
import { locales } from '@/shared/i18n/routing';
import { type AccountDict } from '@/shared/i18n/types';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { PhoneInputField } from '@/shared/ui/input/phone-input';
import { Label } from '@/shared/ui/label';
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio-group';
import { Text } from '@/shared/ui/text';

import { BirthDateField } from './birth-date-field';
import { updateProfileAction } from '../api/auth-actions';
import {
  profileSchema,
  type AccountErrorKey,
  type ProfileInput,
  type ProfileValues,
} from '../model/auth.schema';

interface ProfileFormProps {
  dict: AccountDict;
  defaultValues: ProfileInput;
  /** `complete`: the one-time step after Google sign-in, then the account page */
  mode: 'complete' | 'edit';
  /** `edit`: called after a successful save (the page data is refreshed too) */
  onSaved?: () => void;
  /** `edit`: shows "Cancel" next to "Save" */
  onCancel?: () => void;
}

/** First name and phone (required), last name and date of birth (optional) and the news-and-offers choice of the own account. */
export function ProfileForm({
  dict,
  defaultValues,
  mode,
  onSaved,
  onCancel,
}: ProfileFormProps) {
  const id = useId();
  const router = useRouter();
  const [serverError, setServerError] = useState<AccountErrorKey | null>(null);
  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues,
  });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const fieldError = (message?: string) =>
    message ? dict.errors[message as AccountErrorKey] : undefined;

  const onSubmit = handleSubmit(async values => {
    setServerError(null);
    const result = await updateProfileAction(values);
    if (!result.ok) {
      setServerError(result.error);
    } else if (mode === 'complete') {
      router.replace(routes.account);
    } else {
      router.refresh();
      onSaved?.();
    }
  });

  return (
    <FormProvider {...form}>
      <form
        method="post"
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-first`} required>
              {dict.fields.firstName}
            </Label>
            <Input
              id={`${id}-first`}
              autoComplete="given-name"
              error={fieldError(errors.firstName?.message)}
              {...register('firstName')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-last`}>{dict.fields.lastName}</Label>
            <Input
              id={`${id}-last`}
              autoComplete="family-name"
              error={fieldError(errors.lastName?.message)}
              {...register('lastName')}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-phone`} required>
            {dict.fields.phone}
          </Label>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <PhoneInputField
                name="phone"
                id={`${id}-phone`}
                disabled={isSubmitting}
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldError(errors.phone?.message)}
              />
            )}
          />
        </div>
        <BirthDateField dict={dict} idPrefix={id} />
        <Controller
          name="locale"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-1.5">
              <Text
                as="span"
                id={`${id}-locale`}
                className="font-caption ml-1 text-base xl:text-lg"
              >
                {dict.fields.emailLanguage}
              </Text>
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                aria-labelledby={`${id}-locale`}
                className="flex flex-wrap gap-x-5 gap-y-3 py-2"
              >
                {locales.map(locale => (
                  <label
                    key={locale}
                    className="font-caption text-foreground flex cursor-pointer items-center gap-2 text-sm md:text-base"
                  >
                    <RadioGroupItem value={locale} />
                    {dict.profile.locale[locale]}
                  </label>
                ))}
              </RadioGroup>
            </div>
          )}
        />
        <Controller
          name="marketingConsent"
          control={control}
          render={({ field }) => (
            <div className="flex items-start gap-3">
              <Checkbox
                ref={field.ref}
                id={`${id}-marketing`}
                checked={field.value}
                onCheckedChange={checked => field.onChange(checked === true)}
                onBlur={field.onBlur}
                className="mt-0.5"
              />
              <label
                htmlFor={`${id}-marketing`}
                className="font-caption text-foreground cursor-pointer text-sm leading-snug"
              >
                {dict.signUp.marketing}
              </label>
            </div>
          )}
        />
        {serverError ? (
          <Text role="alert" size="small" variant="error">
            {dict.errors[serverError]}
          </Text>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={isSubmitting}>
            {dict.profile.save}
          </Button>
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onCancel}
            >
              {dict.profile.cancel}
            </Button>
          ) : null}
        </div>
      </form>
    </FormProvider>
  );
}

import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { z } from 'zod';

import { genders } from '@/entities/customer';
import { type AccountDict } from '@/shared/i18n/types';

import { getBirthDateIssue, toIsoBirthDate } from '../lib/birth-date';

export type AccountErrorKey = keyof AccountDict['errors'];

// The messages are dictionary keys; the forms translate them
const message = (key: AccountErrorKey) => key;

const email = z
  .string()
  .transform(value => value.replace(/\s+/g, ''))
  .pipe(z.string().min(1, message('required')).email(message('invalidEmail')));

const currentPassword = z
  .string()
  .min(1, message('required'))
  .max(72, message('passwordTooLong'));

const newPassword = z
  .string()
  .min(8, message('passwordTooShort'))
  // bcrypt on the backend only uses the first 72 bytes
  .refine(
    value => new TextEncoder().encode(value).length <= 72,
    message('passwordTooLong'),
  );

const passwordRepeat = z.string().min(1, message('required'));

const passwordsMatch = ({
  password,
  passwordRepeat: repeat,
}: {
  password: string;
  passwordRepeat: string;
}) => password === repeat;
const mismatch = {
  message: message('passwordsMismatch'),
  path: ['passwordRepeat'],
};

// The phone input emits digits without "+" and starts with the country code alone
const parsePhone = (value: string) =>
  parsePhoneNumberFromString(value.startsWith('+') ? value : `+${value}`);
const isBlankPhone = (value: string) => value.replace(/\D/g, '').length <= 4;

/** Required: blank (only the country code) → "required", otherwise a valid number, output as E.164. */
const requiredPhone = z
  .string()
  .superRefine((value, ctx) => {
    if (isBlankPhone(value)) {
      ctx.addIssue({ code: 'custom', message: message('required') });
    } else if (!parsePhone(value)?.isValid()) {
      ctx.addIssue({ code: 'custom', message: message('invalidPhone') });
    }
  })
  .transform(value => parsePhone(value)?.number ?? value);

const optionalGender = z.enum(genders).optional();

/**
 * Optional, typed as `ДД.ММ.РРРР` (ISO is accepted too, for the server re-check): blank →
 * undefined; otherwise a real date, no future, at least `MIN_AGE_YEARS` old. Output: ISO.
 */
const optionalBirthDate = z
  .string()
  .optional()
  .superRefine((value, ctx) => {
    if (!value) {
      return;
    }
    const iso = toIsoBirthDate(value);
    const issue = iso ? getBirthDateIssue(iso) : 'invalidBirthDate';
    if (issue) {
      ctx.addIssue({ code: 'custom', message: message(issue) });
    }
  })
  .transform(value => (value ? (toIsoBirthDate(value) ?? value) : undefined));

const personName = z
  .string()
  .trim()
  .min(1, message('required'))
  .max(100, message('nameTooLong'));

export const signInSchema = z.object({ email, password: currentPassword });

export const signUpSchema = z
  .object({
    firstName: personName,
    lastName: personName,
    email,
    phone: requiredPhone,
    gender: optionalGender,
    birthDate: optionalBirthDate,
    password: newPassword,
    passwordRepeat,
    // The terms and the privacy policy must be accepted; the API stores the version
    acceptTerms: z.boolean().refine(value => value, message('acceptTerms')),
    marketingConsent: z.boolean(),
  })
  .refine(passwordsMatch, mismatch);

/** Profile completion and editing (names, phone, gender, date of birth, news and offers). */
export const profileSchema = z.object({
  firstName: personName,
  lastName: personName,
  phone: requiredPhone,
  gender: optionalGender,
  birthDate: optionalBirthDate,
  marketingConsent: z.boolean(),
});

export const forgotPasswordSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password: newPassword, passwordRepeat })
  .refine(passwordsMatch, mismatch);

export const changePasswordSchema = z
  .object({ currentPassword, password: newPassword, passwordRepeat })
  .refine(passwordsMatch, mismatch);

export const linkTokenSchema = z.string().min(1).max(128);

export type SignInInput = z.input<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUpValues = z.output<typeof signUpSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileValues = z.output<typeof profileSchema>;
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export type NewPasswordInput = z.input<typeof newPasswordSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

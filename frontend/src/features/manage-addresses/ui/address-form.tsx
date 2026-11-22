'use client';

import { useId, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import { type AddressInput } from '@/entities/address';
import { deliveryRegions, ukraineDeliveryMethods } from '@/entities/order';
import { type AccountDict } from '@/shared/i18n/types';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { ErrorMessage } from '@/shared/ui/error-message';
import { Icon } from '@/shared/ui/icon';
import { getInputClasses, Input } from '@/shared/ui/input';
import { PhoneInputField } from '@/shared/ui/input/phone-input';
import { Label } from '@/shared/ui/label';
import { RadioGroupItem, RadioGroupSegments } from '@/shared/ui/radio-group';
import { Text } from '@/shared/ui/text';

import { saveAddressAction } from '../api/address-actions';
import {
  ADDRESS_FORM_DEFAULTS,
  getAddressFormSchema,
  isPointMethod,
  isStreetMethod,
  type AddressFormFields,
} from '../model/address.schema';

interface AddressFormProps {
  dict: AccountDict['addresses'];
  /** Editing: the saved address (its id and values); none = a new address */
  address?: { id: string; values: AddressFormFields } | undefined;
  serverErrorText: string;
  onSaved: () => void;
  onCancel: () => void;
}

type TextFieldName =
  | 'firstName'
  | 'lastName'
  | 'city'
  | 'npPoint'
  | 'street'
  | 'house'
  | 'flat'
  | 'country'
  | 'postalCode'
  | 'address';

/**
 * "Add address" / edit form with the same structure as the checkout delivery step: region tabs, recipient,
 * then the fields of the chosen delivery method. Labels and validation wording come from `common.checkout`.
 */
export function AddressForm({
  dict,
  address,
  serverErrorText,
  onSaved,
  onCancel,
}: AddressFormProps) {
  const id = useId();
  const t = useTranslations('common.checkout');
  const tv = useTranslations('common.checkout.validation');
  const schema = useMemo(() => getAddressFormSchema(key => tv(key)), [tv]);
  const [hasServerError, setHasServerError] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormFields, unknown, AddressInput>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: address?.values ?? ADDRESS_FORM_DEFAULTS,
  });
  const region = useWatch({ control, name: 'region' });
  const method = useWatch({ control, name: 'deliveryMethod' });
  const isUkraine = region === 'ua';

  const handleRegionChange = (value: string) => {
    const next = value === 'ua' ? 'ua' : 'international';
    setValue('region', next);
    setValue(
      'deliveryMethod',
      next === 'ua' ? 'nova_poshta_branch' : 'international',
    );
    clearErrors();
  };

  const onSubmit = handleSubmit(async () => {
    setHasServerError(false);
    // The action takes the raw values and validates them again on the server
    const result = await saveAddressAction(getValues(), address?.id);
    if (result.ok) {
      onSaved();
    } else {
      setHasServerError(true);
    }
  });

  const textField = (
    name: TextFieldName,
    label: string,
    options: {
      required?: boolean;
      autoComplete?: string;
      placeholder?: string;
      className?: string;
    } = {},
  ) => (
    <div className={cn('flex min-w-0 flex-col', options.className)}>
      <Label htmlFor={`${id}-${name}`} required={options.required}>
        {label}
      </Label>
      <Input
        id={`${id}-${name}`}
        autoComplete={options.autoComplete}
        placeholder={options.placeholder}
        disabled={isSubmitting}
        error={errors[name]?.message}
        {...register(name)}
      />
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Controller
        name="region"
        control={control}
        render={({ field }) => (
          <RadioGroupSegments
            value={field.value}
            onValueChange={handleRegionChange}
            aria-label={t('region.label')}
          >
            {deliveryRegions.map(item => (
              <RadioGroupItem key={item} value={item} variant="segment">
                {t(`region.${item}`)}
              </RadioGroupItem>
            ))}
          </RadioGroupSegments>
        )}
      />

      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        {textField('firstName', t('fields.firstName'), {
          required: true,
          autoComplete: 'given-name',
          placeholder: t('placeholder.firstName'),
        })}
        {textField('lastName', t('fields.lastName'), {
          required: true,
          autoComplete: 'family-name',
          placeholder: t('placeholder.lastName'),
        })}
        <div className="flex min-w-0 flex-col sm:col-span-2">
          <Label htmlFor={`${id}-phone`} required>
            {t('fields.phone')}
          </Label>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <PhoneInputField
                name="phone"
                id={`${id}-phone`}
                disabled={isSubmitting}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={errors.phone?.message}
              />
            )}
          />
        </div>

        {isUkraine ? (
          <div className="flex min-w-0 flex-col sm:col-span-2">
            <Label htmlFor={`${id}-method`}>{t('sections.delivery')}</Label>
            <div className="relative">
              <select
                id={`${id}-method`}
                disabled={isSubmitting}
                className={cn(
                  getInputClasses(false),
                  'cursor-pointer appearance-none truncate pr-11',
                )}
                {...register('deliveryMethod')}
              >
                {ukraineDeliveryMethods.map(option => (
                  <option key={option} value={option}>
                    {t(`delivery.${option}.title`)}
                  </option>
                ))}
              </select>
              <Icon
                name="chevron-down"
                aria-hidden="true"
                className="text-icon pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2"
              />
            </div>
            <div className="min-h-4" />
          </div>
        ) : null}

        {isUkraine ? (
          <>
            {textField('city', t('fields.city'), {
              required: true,
              autoComplete: 'address-level2',
              placeholder: t('placeholder.city'),
              className: 'sm:col-span-2',
            })}
            {isPointMethod(method)
              ? textField(
                  'npPoint',
                  method === 'nova_poshta_locker'
                    ? t('fields.locker')
                    : t('fields.branch'),
                  {
                    required: true,
                    className: 'sm:col-span-2',
                    placeholder:
                      method === 'nova_poshta_locker'
                        ? t('placeholder.lockerNumber')
                        : t('placeholder.branchNumber'),
                  },
                )
              : null}
            {isStreetMethod(method) ? (
              <>
                {textField('street', t('fields.street'), {
                  required: true,
                  autoComplete: 'address-line1',
                  placeholder: t('placeholder.street'),
                  className: 'sm:col-span-2',
                })}
                {textField('house', t('fields.house'), {
                  required: true,
                  placeholder: t('placeholder.house'),
                })}
                {textField('flat', t('fields.flat'), {
                  autoComplete: 'address-line2',
                  placeholder: t('placeholder.flat'),
                })}
              </>
            ) : null}
          </>
        ) : (
          <>
            {textField('country', t('fields.country'), {
              required: true,
              autoComplete: 'country-name',
              placeholder: t('placeholder.country'),
            })}
            {textField('city', t('fields.city'), {
              required: true,
              autoComplete: 'address-level2',
            })}
            {textField('address', t('fields.address'), {
              required: true,
              autoComplete: 'street-address',
              placeholder: t('placeholder.address'),
              className: 'sm:col-span-2',
            })}
            {textField('postalCode', t('fields.postalCode'), {
              required: true,
              autoComplete: 'postal-code',
              placeholder: t('placeholder.postalCode'),
            })}
          </>
        )}
      </div>

      <Controller
        name="isDefault"
        control={control}
        render={({ field }) => (
          <div className="flex items-start gap-3">
            <Checkbox
              ref={field.ref}
              id={`${id}-default`}
              checked={field.value}
              onCheckedChange={checked => field.onChange(checked === true)}
              onBlur={field.onBlur}
              className="mt-0.5"
            />
            <label
              htmlFor={`${id}-default`}
              className="font-caption text-foreground cursor-pointer text-sm leading-snug"
            >
              {dict.makeDefault}
            </label>
          </div>
        )}
      />

      {hasServerError ? (
        <Text role="alert" size="small" variant="error">
          {serverErrorText}
        </Text>
      ) : null}
      <ErrorMessage error={errors.deliveryMethod?.message} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={isSubmitting}>
          {dict.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {dict.cancel}
        </Button>
      </div>
    </form>
  );
}

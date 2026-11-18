'use client';

import { useState } from 'react';

import { parsePhoneNumberFromString } from 'libphonenumber-js';

import { type AccountDict } from '@/shared/i18n/types';
import { Button } from '@/shared/ui/button';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

import { ProfileForm } from './profile-form';
import { type ProfileInput } from '../model/auth.schema';

interface ProfileSettingsProps {
  dict: AccountDict;
  /** The stored profile; also the form's starting values */
  values: ProfileInput;
  /** `id` of the heading, for the surrounding `aria-labelledby` */
  headingId: string;
}

/**
 * Profile block of the account page: the stored data to read, the form only after "Edit".
 * Saving or "Cancel" folds it back.
 */
export function ProfileSettings({
  dict,
  values,
  headingId,
}: ProfileSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const notSet = dict.profile.notSet;
  const rows = [
    {
      label: dict.account.name,
      value: `${values.firstName} ${values.lastName}`.trim() || notSet,
    },
    {
      label: dict.fields.phone,
      value: values.phone
        ? (parsePhoneNumberFromString(values.phone)?.formatInternational() ??
          values.phone)
        : notSet,
    },
    {
      label: dict.fields.gender,
      value:
        values.gender && values.gender !== 'unspecified'
          ? dict.profile.gender[values.gender]
          : notSet,
    },
    { label: dict.fields.birthDate, value: values.birthDate || notSet },
    {
      label: dict.profile.marketing,
      value: values.marketingConsent
        ? dict.profile.marketingOn
        : dict.profile.marketingOff,
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="flex flex-col gap-2">
          <Heading id={headingId} headingLevel="h2" variant="subsection">
            {dict.profile.editTitle}
          </Heading>
          {isSaved ? (
            <Text role="status" size="small" variant="success">
              {dict.profile.saved}
            </Text>
          ) : null}
        </div>
        {isEditing ? null : (
          <Button
            variant="outline"
            className="shrink-0"
            onClick={() => {
              setIsSaved(false);
              setIsEditing(true);
            }}
          >
            {dict.profile.edit}
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="motion-safe:animate-page-enter">
          <ProfileForm
            dict={dict}
            mode="edit"
            defaultValues={values}
            onCancel={() => setIsEditing(false)}
            onSaved={() => {
              setIsEditing(false);
              setIsSaved(true);
            }}
          />
        </div>
      ) : (
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map(row => (
            <div key={row.label} className="flex min-w-0 flex-col gap-1">
              <dt>
                <Text as="span" size="eyebrow" variant="muted">
                  {row.label}
                </Text>
              </dt>
              <dd>
                <Text as="span" className="break-words">
                  {row.value}
                </Text>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

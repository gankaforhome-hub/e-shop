'use client';

import { useState, useTransition } from 'react';

import { formatAddressLine, type SavedAddress } from '@/entities/address';
import { useRouter } from '@/shared/i18n/navigation';
import { type AccountDict } from '@/shared/i18n/types';
import { cn } from '@/shared/lib/utils';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Panel } from '@/shared/ui/panel';
import { Text } from '@/shared/ui/text';

import { AddressForm } from './address-form';
import {
  deleteAddressAction,
  setDefaultAddressAction,
} from '../api/address-actions';
import { toAddressFormFields } from '../model/address.schema';

interface AddressBookProps {
  addresses: SavedAddress[];
  dict: AccountDict;
}

const GRID_CLASS = 'grid gap-4 sm:grid-cols-2 md:gap-6';

/**
 * Saved addresses as tiles (edit, make default, delete with a confirmation) plus a centered
 * "Add address" action tile that opens the form.
 */
export function AddressBook({ addresses, dict }: AddressBookProps) {
  const router = useRouter();
  // `null`: the list; 'new': the empty form; an address: its edit form
  const [editing, setEditing] = useState<SavedAddress | 'new' | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [hasActionError, setHasActionError] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEmpty = addresses.length === 0;

  const openForm = (address: SavedAddress | 'new') => {
    setIsSaved(false);
    setHasActionError(false);
    setEditing(address);
  };

  const runAction = (action: () => Promise<{ ok: boolean }>) =>
    startTransition(async () => {
      setIsSaved(false);
      const result = await action();
      setHasActionError(!result.ok);
      setConfirmingId(null);
      router.refresh();
    });

  if (editing) {
    const isNew = editing === 'new';
    return (
      <Panel aria-label={isNew ? dict.addresses.add : dict.addresses.editTitle}>
        <AddressForm
          // A fresh form for every address
          key={isNew ? 'new' : editing.id}
          dict={dict.addresses}
          address={
            isNew
              ? undefined
              : { id: editing.id, values: toAddressFormFields(editing) }
          }
          serverErrorText={dict.errors.serverError}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setIsSaved(true);
            router.refresh();
          }}
        />
      </Panel>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {isSaved ? (
        <Text role="status" size="small" variant="success">
          {dict.addresses.saved}
        </Text>
      ) : null}
      {hasActionError ? (
        <Text role="alert" size="small" variant="error">
          {dict.addresses.actionFailed}
        </Text>
      ) : null}

      {isEmpty ? (
        <AddAddressTile
          label={dict.addresses.add}
          title={dict.addresses.emptyTitle}
          description={dict.addresses.emptyText}
          onClick={() => openForm('new')}
          className="px-6 py-14 md:py-20"
        />
      ) : (
        <ul className={GRID_CLASS}>
          {addresses.map(address => (
            <li key={address.id}>
              <Panel className="h-full min-h-48 justify-between">
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <Icon
                      name="location"
                      aria-hidden
                      className="text-icon size-5 stroke-[1.25]"
                    />
                    {address.isDefault ? (
                      <Text
                        as="span"
                        size="none"
                        className="bg-muted text-foreground rounded-full px-3 py-1 text-xs"
                      >
                        {dict.addresses.default}
                      </Text>
                    ) : null}
                  </div>
                  <Text className="text-foreground-emphasis text-lg font-medium">
                    {address.firstName} {address.lastName}
                  </Text>
                  <Text size="small">{formatAddressLine(address)}</Text>
                </div>
                <div className="border-border flex flex-col gap-3 border-t pt-4">
                  <Text size="small" variant="muted" className="tabular-nums">
                    {address.phone}
                  </Text>
                  {confirmingId === address.id ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Text as="span" size="small">
                        {dict.addresses.deleteConfirm}
                      </Text>
                      <Button
                        variant="link"
                        className="text-status-error-fg h-auto p-0"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() => deleteAddressAction(address.id))
                        }
                      >
                        {dict.addresses.deleteYes}
                      </Button>
                      <Button
                        variant="link"
                        className="h-auto p-0"
                        disabled={isPending}
                        onClick={() => setConfirmingId(null)}
                      >
                        {dict.addresses.cancel}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      <Button
                        variant="link"
                        className="h-auto p-0"
                        disabled={isPending}
                        onClick={() => openForm(address)}
                      >
                        {dict.addresses.edit}
                      </Button>
                      {address.isDefault ? null : (
                        <Button
                          variant="link"
                          className="h-auto p-0"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => setDefaultAddressAction(address.id))
                          }
                        >
                          {dict.addresses.setDefault}
                        </Button>
                      )}
                      <Button
                        variant="link"
                        className="h-auto p-0"
                        disabled={isPending}
                        onClick={() => setConfirmingId(address.id)}
                      >
                        {dict.addresses.delete}
                      </Button>
                    </div>
                  )}
                </div>
              </Panel>
            </li>
          ))}
          <li>
            <AddAddressTile
              label={dict.addresses.add}
              onClick={() => openForm('new')}
              className="h-full min-h-48"
            />
          </li>
        </ul>
      )}
    </div>
  );
}

interface AddAddressTileProps {
  label: string;
  title?: string;
  description?: string;
  onClick: () => void;
  /** Layout only. */
  className?: string;
}

/** Dashed action tile: plus icon in a circle, centered. With `title` it doubles as the empty state. */
function AddAddressTile({
  label,
  title,
  description,
  onClick,
  className,
}: AddAddressTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'border-border group flex w-full cursor-pointer flex-col items-center justify-center gap-5 rounded-sm border border-dashed text-center outline-none',
        'hover:border-foreground/40 hover:bg-muted/40 duration-(--dur-normal) ease-subtle transition-colors',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2',
        className,
      )}
    >
      <span className="border-border bg-background text-icon group-hover:text-foreground-emphasis duration-(--dur-normal) flex size-14 items-center justify-center rounded-full border transition-colors">
        <Icon name="plus" aria-hidden className="size-6 stroke-[1.25]" />
      </span>
      {title ? (
        <span className="flex max-w-md flex-col gap-2">
          <Text
            as="span"
            className="text-foreground-emphasis text-lg font-medium"
          >
            {title}
          </Text>
          {description ? (
            <Text as="span" size="small" variant="muted">
              {description}
            </Text>
          ) : null}
        </span>
      ) : null}
      {/* Looks like the primary button in the empty state, a quiet label inside the grid */}
      <span
        className={
          title
            ? buttonVariants()
            : 'font-caption text-foreground group-hover:text-foreground-emphasis text-base transition-colors'
        }
      >
        {label}
      </span>
    </button>
  );
}

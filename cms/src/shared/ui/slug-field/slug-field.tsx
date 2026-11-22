'use client';

import { type ComponentProps, type ReactNode, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../alert-dialog';
import { Button } from '../button';
import { Input } from '../input';
import { Label } from '../label';
import { Text } from '../text';

export interface SlugFieldTexts {
  label: string;
  /** Shown instead of the slug while it is empty. */
  empty: string;
  change: string;
  confirmTitle: string;
  confirmDescription: string;
  confirm: string;
  cancel: string;
  revert: string;
}

interface SlugFieldProps {
  id: string;
  /** The current slug (watched form value). */
  value: string;
  /** Path before the slug in the preview: `/collection/`. */
  pathPrefix: string;
  /** A saved entity: its address is locked and changing it asks first. */
  saved: boolean;
  /** The saved slug differs from the current one: offers "Revert". */
  onRevert?: () => void;
  /** Fill the slug from a title, one button per language. */
  generators: { label: string; disabled: boolean; onClick: () => void }[];
  /** The registered input (react-hook-form `register('slug')`). */
  input: ComponentProps<'input'>;
  hint?: ReactNode;
  /** Translated error text; opens the field. */
  error?: string;
  texts: SlugFieldTexts;
}

/**
 * The site address of an entity: a read-only preview that follows the title; "Change address"
 * opens the field with "from the Ukrainian / English title". A saved entity asks first, because
 * old links then lead to the new address.
 */
export function SlugField({
  id,
  value,
  pathPrefix,
  saved,
  onRevert,
  generators,
  input,
  hint,
  error,
  texts,
}: SlugFieldProps) {
  const [open, setOpen] = useState(false);
  const isOpen = open || Boolean(error);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') ||
    undefined;

  const changeButton = (
    <Button
      variant="link"
      size="inline"
      onClick={saved ? undefined : () => setOpen(true)}
    >
      {texts.change}
    </Button>
  );

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{texts.label}</Label>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Text
          as="span"
          size="sm"
          variant="muted"
          className="font-mono break-all"
        >
          {pathPrefix}
          <Text as="span" size="sm" variant={value ? 'emphasis' : 'muted'}>
            {value || texts.empty}
          </Text>
        </Text>
        {isOpen ? null : saved ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>{changeButton}</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>{texts.confirmTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {texts.confirmDescription}
              </AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel asChild>
                  <Button variant="ghost">{texts.cancel}</Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild onClick={() => setOpen(true)}>
                  <Button>{texts.confirm}</Button>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          changeButton
        )}
      </div>
      {/* Always mounted: the form keeps writing the proposal into it while it is closed */}
      <div hidden={!isOpen} className="flex flex-col gap-1.5">
        <Input
          {...input}
          id={id}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        <div className="flex flex-wrap items-center gap-x-4">
          {generators.map(generator => (
            <Button
              key={generator.label}
              variant="link"
              size="inline"
              disabled={generator.disabled}
              onClick={generator.onClick}
            >
              {generator.label}
            </Button>
          ))}
          {onRevert ? (
            <Button variant="link" size="inline" onClick={onRevert}>
              {texts.revert}
            </Button>
          ) : null}
        </div>
      </div>
      {hint ? (
        <Text id={hintId} size="xs" variant="muted">
          {hint}
        </Text>
      ) : null}
      {error ? (
        <Text id={errorId} size="xs" variant="destructive">
          {error}
        </Text>
      ) : null}
    </div>
  );
}

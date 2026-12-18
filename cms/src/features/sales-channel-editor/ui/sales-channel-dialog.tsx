'use client';

import { type ReactNode, useId, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useTranslations } from 'next-intl';

import { type AdminSalesChannel } from '@/entities/product';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';
import { Textarea } from '@/shared/ui/textarea';

import { saveSalesChannelAction } from '../api/sales-channel-actions';
import {
  salesChannelFormSchema,
  type SalesChannelErrorKey,
  type SalesChannelFormInput,
  type SalesChannelFormValues,
} from '../model/sales-channel.schema';

interface SalesChannelDialogProps {
  /** Absent: a new channel. */
  channel?: AdminSalesChannel;
  /** The button that opens the dialog. */
  trigger: ReactNode;
  onSaved?: (channel: AdminSalesChannel) => void;
}

const toValues = (channel?: AdminSalesChannel): SalesChannelFormInput => ({
  name: channel?.name ?? '',
  description: channel?.description ?? '',
});

/** Create or edit a sales channel (name and comment) in a modal. */
export function SalesChannelDialog({
  channel,
  trigger,
  onSaved,
}: SalesChannelDialogProps) {
  const t = useTranslations('salesChannels');
  const id = useId();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<SalesChannelErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SalesChannelFormInput, unknown, SalesChannelFormValues>({
    resolver: zodResolver(salesChannelFormSchema),
    defaultValues: toValues(channel),
    mode: 'onTouched',
  });

  const onOpenChange = (next: boolean) => {
    // Every opening starts from the stored values
    if (next) {
      reset(toValues(channel));
      setFormError(null);
    }
    setOpen(next);
  };

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    const result = await saveSalesChannelAction(channel?.id ?? null, values);
    if (result.ok) {
      setOpen(false);
      onSaved?.(result.channel);
      return;
    }
    if (result.field) {
      setError(result.field, { message: result.error }, { shouldFocus: true });
    } else {
      setFormError(result.error);
    }
  });

  const errorText = (message?: string) =>
    message ? t(`errors.${message as SalesChannelErrorKey}`) : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent closeLabel={t('dialog.close')}>
        <DialogTitle>
          {channel ? t('dialog.editTitle') : t('dialog.newTitle')}
        </DialogTitle>
        <DialogDescription>{t('dialog.description')}</DialogDescription>
        <form
          onSubmit={event => {
            event.stopPropagation();
            void onSubmit(event);
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            id={`${id}-name`}
            label={t('form.name')}
            hint={t('form.nameHint')}
            error={errorText(errors.name?.message)}
          >
            <Input maxLength={60} autoComplete="off" {...register('name')} />
          </FormField>
          <FormField
            id={`${id}-description`}
            label={t('form.description')}
            hint={t('form.descriptionHint')}
            error={errorText(errors.description?.message)}
          >
            <Textarea rows={3} maxLength={500} {...register('description')} />
          </FormField>
          {formError ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${formError}`)}
            </Text>
          ) : null}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost" disabled={isSubmitting}>
                {t('dialog.cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t('dialog.saving')
                : channel
                  ? t('dialog.save')
                  : t('dialog.create')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import { type AdminSalesChannel } from '@/entities/product';
import { routes } from '@/shared/config/routes';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { cn } from '@/shared/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import {
  DragHandle,
  SortableList,
  useSortableItem,
} from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';

import { SalesChannelDialog } from './sales-channel-dialog';
import {
  deleteSalesChannelAction,
  reorderSalesChannelsAction,
} from '../api/sales-channel-actions';
import { type SalesChannelErrorKey } from '../model/sales-channel.schema';

function DeleteChannelButton({ channel }: { channel: AdminSalesChannel }) {
  const t = useTranslations('salesChannels');
  const router = useRouter();
  const [error, setError] = useState<SalesChannelErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const title = channel.name;

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await deleteSalesChannelAction(channel.id);
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  return (
    <AlertDialog onOpenChange={open => open && setError(null)}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghostDestructive"
          size="icon"
          aria-label={t('delete.button', { title })}
          // The site channel and a channel in use can't be deleted: say why instead of offering it
          disabled={Boolean(channel.key) || channel.productCount > 0}
          title={
            channel.key
              ? t('delete.siteHint')
              : channel.productCount > 0
                ? t('delete.inUseHint', { count: channel.productCount })
                : undefined
          }
        >
          <Icon name="delete" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{t('delete.title', { title })}</AlertDialogTitle>
        <AlertDialogDescription>
          {t('delete.description')}
        </AlertDialogDescription>
        {error ? (
          <Text role="alert" size="sm" variant="destructive">
            {t(`errors.${error}`)}
          </Text>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="ghost" disabled={isPending}>
              {t('dialog.cancel')}
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction
            asChild
            onClick={event => {
              event.preventDefault();
              confirm();
            }}
          >
            <Button variant="destructive" disabled={isPending}>
              {t('delete.confirm')}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** One channel, draggable by its handle. */
function ChannelRow({
  channel,
  onSaved,
}: {
  channel: AdminSalesChannel;
  onSaved: () => void;
}) {
  const t = useTranslations('salesChannels');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    channel.id,
  );
  const title = channel.name;

  return (
    <li
      ref={itemRef}
      style={itemStyle}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <DragHandle
        handleProps={handleProps}
        label={t('list.dragHandle', { title })}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium text-foreground-emphasis">
          {title}
          {channel.key ? (
            <span className="font-normal text-muted-foreground">
              {' · '}
              {t('list.siteNote')}
            </span>
          ) : null}
        </span>
        {channel.inCrm === false ? (
          <span className="text-xs text-destructive">
            {t('list.notInCrm', { name: channel.name })}
          </span>
        ) : null}
        {channel.description ? (
          <span className="text-xs whitespace-pre-line text-muted-foreground">
            {channel.description}
          </span>
        ) : null}
        {channel.productCount > 0 ? (
          <AppLink
            href={routes.catalog.productsQuery(
              new URLSearchParams({ channel: channel.id }).toString(),
            )}
            className="w-fit text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            {t('list.products', { count: channel.productCount })}
          </AppLink>
        ) : (
          <span className="text-xs text-muted-foreground">
            {t('list.products', { count: 0 })}
          </span>
        )}
      </div>
      <div className="flex shrink-0 gap-1">
        <SalesChannelDialog
          channel={channel}
          onSaved={onSaved}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('edit', { title })}
            >
              <Icon name="edit" />
            </Button>
          }
        />
        <DeleteChannelButton channel={channel} />
      </div>
    </li>
  );
}

/**
 * Sales channels (the site included), in the order the product form and filters show them. Rows are
 * dragged by the handle and the order is saved on drop; on a failure the list goes back to the
 * server order. Create, rename and delete happen in dialogs.
 */
export function SalesChannelsTable({
  channels,
}: {
  channels: AdminSalesChannel[];
}) {
  const t = useTranslations('salesChannels');
  const router = useRouter();
  const refresh = () => router.refresh();
  const [items, setItems] = useState(channels);
  // A refresh after a create, edit, delete or reorder brings new props: show them
  const [shownProps, setShownProps] = useState(channels);
  if (channels !== shownProps) {
    setShownProps(channels);
    setItems(channels);
  }
  const [error, setError] = useState<SalesChannelErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const sortableTexts = useSortableTexts();
  const nameOf = (id: string | number) =>
    items.find(item => item.id === id)?.name ?? String(id);

  const onMove = (from: number, to: number) => {
    const next = arrayMove(items, from, to);
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderSalesChannelsAction(
        next.map(item => item.id),
      );
      if (!result.ok) {
        setError(result.error);
        setItems(channels);
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <SalesChannelDialog
          onSaved={refresh}
          trigger={
            <Button>
              <Icon name="add" />
              {t('new')}
            </Button>
          }
        />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon="channels"
          title={t('empty.title')}
          description={t('empty.description')}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Text size="sm" variant="muted">
            {t('list.hint')}
          </Text>
          {error ? (
            <Text role="alert" size="sm" variant="destructive">
              {t(`errors.${error}`)}
            </Text>
          ) : null}
          <SortableList
            ids={items.map(item => item.id)}
            onMove={onMove}
            titleOf={nameOf}
            texts={sortableTexts}
            disabled={isPending}
          >
            <ol
              className={cn(
                'flex flex-col rounded-xl border border-border bg-card shadow-card transition-opacity duration-(--dur-normal)',
                isPending && 'opacity-60',
              )}
            >
              {items.map(channel => (
                <ChannelRow
                  key={channel.id}
                  channel={channel}
                  onSaved={refresh}
                />
              ))}
            </ol>
          </SortableList>
        </div>
      )}
    </div>
  );
}

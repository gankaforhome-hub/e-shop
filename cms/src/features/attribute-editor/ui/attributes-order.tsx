'use client';

import { useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import { type Attribute } from '@/entities/product';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import {
  DragHandle,
  SortableList,
  useSortableItem,
} from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';

import { reorderAttributesAction } from '../api/attribute-actions';
import { type AttributeErrorKey } from '../model/attribute.schema';

const titleOf = (attribute: Attribute) =>
  attribute.names.find(name => name.languageCode === 'uk')?.text ??
  attribute.key;

function OrderRow({ attribute }: { attribute: Attribute }) {
  const t = useTranslations('attributes');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    attribute.key,
  );
  const title = titleOf(attribute);

  return (
    <li
      ref={itemRef}
      style={itemStyle}
      className={cn(
        'flex items-center gap-3 border-b border-border bg-card px-3 py-2 first:rounded-t-xl last:rounded-b-xl last:border-b-0',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <DragHandle
        handleProps={handleProps}
        label={t('values.dragHandle', { title })}
      />
      <span className="min-w-0 flex-1 truncate font-medium text-foreground-emphasis">
        {title}
      </span>
      <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline">
        {attribute.key}
      </span>
      <Button asChild variant="ghost" size="icon">
        <AppLink
          href={routes.catalog.attribute(attribute.key)}
          aria-label={t('table.editAria', { title })}
          title={t('table.edit')}
        >
          <Icon name="edit" />
        </AppLink>
      </Button>
    </li>
  );
}

/**
 * The global attribute order (product page specifications, variant options, the catalog without a
 * category keeps its own list). Dragged by the handle, saved on drop; on a failure the list goes
 * back to the server order.
 */
export function AttributesOrder({ attributes }: { attributes: Attribute[] }) {
  const t = useTranslations('attributes');
  const router = useRouter();
  const [items, setItems] = useState(attributes);
  // A refresh after a change brings new props: show them
  const [shownProps, setShownProps] = useState(attributes);
  if (attributes !== shownProps) {
    setShownProps(attributes);
    setItems(attributes);
  }
  const [error, setError] = useState<AttributeErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const sortableTexts = useSortableTexts();
  const keys = items.map(item => item.key);
  const nameOf = (key: string) => {
    const attribute = items.find(item => item.key === key);
    return attribute ? titleOf(attribute) : key;
  };

  const onMove = (from: number, to: number) => {
    const next = arrayMove(items, from, to);
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderAttributesAction(next.map(item => item.key));
      if (!result.ok) {
        setError(result.error);
        setItems(attributes);
      }
      router.refresh();
    });
  };

  if (items.length < 2) {
    return null;
  }

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('order.title')}
        </Heading>
        <Text size="sm" variant="muted">
          {t('order.hint')}
        </Text>
      </div>
      {error ? (
        <Text role="alert" size="sm" variant="destructive">
          {t(`errors.${error}`)}
        </Text>
      ) : null}
      <SortableList
        ids={keys}
        onMove={onMove}
        titleOf={nameOf}
        texts={sortableTexts}
        disabled={isPending}
      >
        <ol
          className={cn(
            'flex flex-col rounded-xl border border-border bg-card transition-opacity duration-(--dur-normal)',
            isPending && 'opacity-60',
          )}
        >
          {items.map(attribute => (
            <OrderRow key={attribute.key} attribute={attribute} />
          ))}
        </ol>
      </SortableList>
    </Card>
  );
}

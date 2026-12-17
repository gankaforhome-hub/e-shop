'use client';

import { useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import {
  getCategoryTitle,
  getImageThumbnail,
  type AdminCategory,
} from '@/entities/category';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import {
  DragHandle,
  SortableList,
  useSortableItem,
} from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

import {
  reorderCategoriesAction,
  type ManageCategoriesErrorKey,
} from '../api/manage-categories-actions';

interface CategoriesListProps {
  categories: AdminCategory[];
}

/**
 * Site categories in storefront order. Rows are dragged by the handle (pointer, touch or
 * keyboard) and the new order is saved on drop; on a failure the list goes back to the server order.
 */
export function CategoriesList({ categories }: CategoriesListProps) {
  const t = useTranslations('categories.list');
  const tErrors = useTranslations('categories.manageErrors');
  const router = useRouter();
  const [items, setItems] = useState(categories);
  const [error, setError] = useState<ManageCategoriesErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();
  const sortableTexts = useSortableTexts();
  const ids = items.map(item => item.id);
  const titleOf = (id: string) => {
    const category = items.find(item => item.id === id);
    return category ? getCategoryTitle(category) : id;
  };

  const onMove = (from: number, to: number) => {
    const next = arrayMove(items, from, to);
    setItems(next);
    startTransition(async () => {
      setError(null);
      const result = await reorderCategoriesAction(next.map(c => c.id));
      if (!result.ok) {
        setError(result.error);
        setItems(categories);
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('hint')}
      </Text>
      {error ? (
        <Text role="alert" size="sm" variant="destructive">
          {tErrors(error)}
        </Text>
      ) : null}
      <SortableList
        ids={ids}
        onMove={onMove}
        titleOf={titleOf}
        texts={sortableTexts}
        disabled={isPending}
      >
        <ol
          className={cn(
            'flex flex-col rounded-xl border border-border bg-card shadow-card transition-opacity duration-(--dur-normal)',
            isPending && 'opacity-60',
          )}
        >
          {items.map(category => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ol>
      </SortableList>
    </div>
  );
}

/** One category, draggable by its handle. */
function CategoryRow({ category }: { category: AdminCategory }) {
  const t = useTranslations('categories.list');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    category.id,
  );
  const thumbnail = getImageThumbnail(category);
  const title = getCategoryTitle(category);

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
        label={t('dragHandle', { title })}
      />
      <Thumbnail
        src={thumbnail?.publicUrl}
        objectPosition={category.image?.objectPosition}
        fallback="categories"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <AppLink
          href={routes.catalog.category(category.id)}
          className="truncate font-medium text-foreground-emphasis hover:underline"
        >
          {title}
        </AppLink>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span className="font-mono">{category.slug}</span>
          <span>{category.isActive ? t('active') : t('hidden')}</span>
          {category.external ? (
            <span
              className={cn(category.external.missingAt && 'text-destructive')}
            >
              {category.external.missingAt
                ? t('crmMissing', { name: category.external.name })
                : t('crmLinked', { name: category.external.name })}
            </span>
          ) : (
            <span>{t('crmNone')}</span>
          )}
        </span>
      </div>
      <Button asChild variant="ghost" size="icon">
        <AppLink
          href={routes.catalog.category(category.id)}
          aria-label={t('edit', { title })}
        >
          <Icon name="edit" />
        </AppLink>
      </Button>
    </li>
  );
}

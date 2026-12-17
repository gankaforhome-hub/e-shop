'use client';

import { useState, useTransition } from 'react';

import { arrayMove } from '@dnd-kit/sortable';

import { useTranslations } from 'next-intl';

import {
  getAutomaticHomeProducts,
  getHomePreview,
  HOME_FEATURED_LIMIT,
  HOME_ROW,
  type HomeFeatured,
  type HomeFeaturedProduct,
  type HomeProductAvailability,
} from '@/entities/home';
import { getMediaThumbnail } from '@/entities/product';
import { useSortableTexts } from '@/shared/i18n/use-sortable-texts';
import { useLeaveWarning } from '@/shared/lib/use-leave-warning';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { type ItemPickerOption, ItemSearch } from '@/shared/ui/item-picker';
import { SortableList, useSortableItem } from '@/shared/ui/sortable';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

import {
  saveHomeFeaturedAction,
  type HomeFeaturedErrorKey,
} from '../api/home-featured-actions';

interface HomeFeaturedEditorProps {
  featured: HomeFeatured;
}

interface BlockCardProps {
  product: HomeFeaturedProduct;
  position: number;
  /** Left out by the rounding to whole rows of four */
  cut: boolean;
  disabled: boolean;
  onRemove: () => void;
}

/** Sold out stands out; pre-order in the brand accent; in stock stays quiet. */
const AVAILABILITY_TONE = {
  in_stock: 'muted',
  pre_order: 'brand',
  out_of_stock: 'destructive',
} as const satisfies Record<
  HomeProductAvailability,
  'muted' | 'brand' | 'destructive'
>;

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

const titleOf = (product: HomeFeaturedProduct) =>
  product.title ?? product.sku ?? product.id;

/** One card of the block: dragged as a whole (pointer, touch, keyboard), removed by its cross. */
function BlockCard({
  product,
  position,
  cut,
  disabled,
  onRemove,
}: BlockCardProps) {
  const t = useTranslations('home.featured');
  const { itemRef, itemStyle, isDragging, handleProps } = useSortableItem(
    product.id,
    disabled,
  );
  const thumb = getMediaThumbnail(product.image);
  const title = titleOf(product);
  const muted = !product.visible || cut;

  return (
    <li
      ref={itemRef}
      style={itemStyle}
      className={cn('relative', isDragging && 'z-10')}
    >
      <div
        {...handleProps}
        aria-label={`${t('dragHandle')}: ${title}`}
        className={cn(
          'flex cursor-grab touch-none flex-col gap-1.5 rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing',
          isDragging && 'bg-card shadow-lg',
          disabled && 'cursor-default',
        )}
      >
        <Thumbnail
          src={thumb?.publicUrl}
          objectPosition={product.image?.objectPosition}
          className={cn('aspect-square', muted && 'opacity-50')}
        >
          <span className="absolute top-1.5 left-1.5 rounded-md bg-card/90 px-1.5 text-xs font-semibold text-foreground-emphasis">
            {position}
          </span>
        </Thumbnail>
        <Text
          as="span"
          size="xs"
          weight="medium"
          variant="emphasis"
          className="line-clamp-2"
        >
          {title}
        </Text>
        <Text as="span" size="xs" variant="muted" className="truncate">
          {[
            product.sku,
            !product.visible && t('hidden'),
            product.visible && cut && t('notShown'),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <span className="flex flex-wrap gap-x-2">
          <Text
            as="span"
            size="xs"
            weight="medium"
            variant={AVAILABILITY_TONE[product.availability]}
          >
            {t(`availability.${product.availability}`)}
          </Text>
          {product.isNew ? (
            <Text as="span" size="xs" weight="medium" variant="brand">
              {t('new')}
            </Text>
          ) : null}
        </span>
      </div>
      {/* Outside the drag area: a press here never starts a drag */}
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`${t('remove')}: ${title}`}
        disabled={disabled}
        onClick={onRemove}
        className="absolute top-2.5 right-2.5 size-7 rounded-full bg-card/95"
      >
        <Icon name="close" />
      </Button>
    </li>
  );
}

/**
 * The cards of the home "Recommended" block, as the site shows them: drag to reorder, the cross
 * removes a card, the search below adds one (up to 8). Without a saved list it starts with the
 * automatic new products. The site shows whole rows of four; saved by "Save".
 */
export function HomeFeaturedEditor({ featured }: HomeFeaturedEditorProps) {
  const t = useTranslations('home.featured');
  const sortableTexts = useSortableTexts();
  const automaticIds = getAutomaticHomeProducts(featured.products).map(
    product => product.id,
  );
  // Without a saved list the site shows the automatic products: the editor starts with them
  const [ownList, setOwnList] = useState(featured.productIds.length > 0);
  const [saved, setSaved] = useState(
    ownList ? featured.productIds : automaticIds,
  );
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState<HomeFeaturedErrorKey | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [saving, startSaving] = useTransition();
  const dirty = !sameList(saved, draft);
  const full = draft.length >= HOME_FEATURED_LIMIT;
  useLeaveWarning(dirty && !saving);

  const byId = new Map(featured.products.map(product => [product.id, product]));
  const cards = draft.flatMap(id => byId.get(id) ?? []);
  const preview = getHomePreview(featured.products, draft);
  const shownIds = new Set(
    preview.automatic ? [] : preview.cards.map(product => product.id),
  );
  const visibleCount = cards.filter(product => product.visible).length;
  const shown = preview.automatic ? 0 : preview.cards.length;
  const next = Math.min(HOME_FEATURED_LIMIT, shown + HOME_ROW);

  const options: ItemPickerOption[] = featured.products
    .filter(product => !draft.includes(product.id))
    .map(product => ({
      id: product.id,
      title: titleOf(product),
      ...(product.sku && { subtitle: product.sku }),
      imageUrl: getMediaThumbnail(product.image)?.publicUrl,
      // What gets added: stock state, "new", hidden from the site
      note: [
        t(`availability.${product.availability}`),
        product.isNew && t('new'),
        !product.visible && t('hidden'),
      ]
        .filter(Boolean)
        .join(' · '),
    }));

  const change = (ids: string[]) => {
    setDraft(ids);
    setError(null);
    setJustSaved(false);
  };

  const onMove = (from: number, to: number) =>
    change(arrayMove(draft, from, to));

  const save = () =>
    startSaving(async () => {
      const result = await saveHomeFeaturedAction(draft);
      if (result.ok) {
        setSaved(draft);
        setOwnList(draft.length > 0);
        setJustSaved(true);
      } else {
        setError(result.error);
      }
    });

  const summary =
    draft.length === 0
      ? t('emptyList')
      : preview.automatic
        ? t('tooFew')
        : visibleCount > shown && shown < HOME_FEATURED_LIMIT
          ? t('partial', { shown, missing: next - visibleCount, next })
          : t('shown', { shown });

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('title')}
        </Heading>
        <Text size="sm" variant="muted">
          {t('hint', { max: HOME_FEATURED_LIMIT })}
        </Text>
        {!ownList && !dirty ? (
          <Text size="sm" variant="brand">
            {t('autoNote')}
          </Text>
        ) : null}
      </div>

      {cards.length > 0 ? (
        <SortableList
          ids={draft}
          onMove={onMove}
          titleOf={id => {
            const product = byId.get(id);
            return product ? titleOf(product) : id;
          }}
          texts={sortableTexts}
          layout="grid"
          disabled={saving}
        >
          <ol
            className={cn(
              'grid grid-cols-2 gap-3 transition-opacity duration-(--dur-normal) sm:grid-cols-4',
              saving && 'opacity-60',
            )}
          >
            {cards.map((product, index) => (
              <BlockCard
                key={product.id}
                product={product}
                position={index + 1}
                cut={product.visible && !shownIds.has(product.id)}
                disabled={saving}
                onRemove={() => change(draft.filter(id => id !== product.id))}
              />
            ))}
          </ol>
        </SortableList>
      ) : null}

      <Text size="sm" variant={preview.automatic ? 'brand' : 'muted'}>
        {summary}
      </Text>

      {/* Below the cards: the list opens downwards and never pushes the cards */}
      <div className="flex flex-col gap-1.5">
        <Text as="span" size="sm" weight="medium" variant="emphasis">
          {t('addTitle')}
        </Text>
        <ItemSearch
          options={options}
          onPick={id => change([...draft, id])}
          keepOpen={draft.length + 1 < HOME_FEATURED_LIMIT}
          disabled={saving || full}
          texts={{
            searchLabel: t('search'),
            searchPlaceholder: full
              ? t('full', { max: HOME_FEATURED_LIMIT })
              : t('search'),
            noResults: t('noResults'),
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Text
          role={error ? 'alert' : 'status'}
          size="sm"
          variant={error ? 'destructive' : 'muted'}
        >
          {error
            ? t(`errors.${error}`)
            : dirty
              ? t('unsaved')
              : justSaved
                ? t('saved')
                : null}
        </Text>
        {!sameList(draft, automaticIds) ? (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => change(automaticIds)}
          >
            {t('fillNew')}
          </Button>
        ) : null}
        <Button type="button" onClick={save} disabled={saving || !dirty}>
          {saving ? t('saving') : t('save')}
        </Button>
      </div>
    </Card>
  );
}

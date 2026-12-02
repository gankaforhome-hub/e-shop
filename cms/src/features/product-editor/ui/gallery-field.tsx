'use client';

import { type ComponentType, useState } from 'react';

import { useTranslations } from 'next-intl';

import { type Media } from '@/entities/media';
import { MEDIA_FITS, type MediaFit } from '@/entities/product';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import { Segmented, segmentedItemVariants } from '@/shared/ui/segmented';
import { Text } from '@/shared/ui/text';

import { MediaThumb } from './media-thumb';

/** The image picker the page plugs in (`MediaField` of `features/upload-media`). */
export interface ProductImageFieldProps {
  label: string;
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: '1/1' | '570/585' | '16/9';
  disabled?: boolean;
  /** `add`: a compact "add a photo" tile instead of the empty preview */
  variant?: 'default' | 'add';
  /** `add` only: several files at once, up to `maxFiles`, reported together by `onAdd` */
  multiple?: boolean;
  maxFiles?: number;
  onAdd?: (media: Media[]) => void;
}

export type GalleryItem = { media: Media; objectFit: MediaFit };

interface GalleryFieldProps {
  value: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  ImageField: ComponentType<ProductImageFieldProps>;
  disabled?: boolean;
}

const MAX_IMAGES = 30;
// The storefront product card and product page gallery are square (`aspect-square`)
const CARD_ASPECT = '1/1';
const CARD_RATIO = 1;
// The API takes 20 uploads a minute (backend UPLOAD_THROTTLE): one pick stays below it
const UPLOADS_PER_PICK = 20;

/** A photo of another shape is cropped by the card: its visible area is worth a look. */
const needsArea = (media: Media) =>
  Math.abs(media.width / media.height / CARD_RATIO - 1) > 0.01;

/** Photos whose area is shown one after another (`total` for "2 of 3"). */
type AreaQueue = { ids: string[]; total: number };

/**
 * The product gallery: ordered, the first is the lead image. Each photo either fills the card
 * (its visible area is chosen in a dialog) or is shown whole with margins. New images come from
 * the plugged-in upload field; a repeated image is not added twice.
 */
export function GalleryField({
  value,
  onChange,
  ImageField,
  disabled = false,
}: GalleryFieldProps) {
  const t = useTranslations('products.gallery');
  // The photos whose visible area is being chosen; the first one is in the dialog
  const [queue, setQueue] = useState<AreaQueue>({ ids: [], total: 0 });
  const editingId = queue.ids[0];
  const editingIndex = value.findIndex(item => item.media.id === editingId);
  const editing = value[editingIndex];
  const step = queue.total - queue.ids.length + 1;

  const openArea = (id: string) => setQueue({ ids: [id], total: 1 });
  const nextArea = () =>
    setQueue(current => ({ ...current, ids: current.ids.slice(1) }));
  const closeArea = () => setQueue({ ids: [], total: 0 });

  const add = (media: Media[]) => {
    const added = media.filter(
      (item, index) =>
        !value.some(other => other.media.id === item.id) &&
        media.findIndex(other => other.id === item.id) === index,
    );
    if (added.length === 0) {
      return;
    }
    onChange([
      ...value,
      ...added.map(item => ({ media: item, objectFit: 'COVER' as const })),
    ]);
    // Right after the upload: choose the visible part of every photo the card would crop
    const ids = added.filter(needsArea).map(item => item.id);
    if (ids.length > 0) {
      setQueue({ ids, total: ids.length });
    }
  };

  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    if (item) {
      next.splice(to, 0, item);
      onChange(next);
    }
  };

  const update = (index: number, changes: Partial<GalleryItem>) =>
    onChange(
      value.map((item, i) => (i === index ? { ...item, ...changes } : item)),
    );

  const label = (index: number) =>
    index === 0 ? t('lead') : t('position', { n: index + 1 });

  return (
    <div className="flex flex-col gap-4">
      {value.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('empty')}
        </Text>
      ) : (
        <>
          <Text size="xs" variant="muted">
            {t('fitHint')}
          </Text>
          <ol className="flex flex-col gap-2">
            {value.map((item, index) => (
              <li
                key={item.media.id}
                // Two rows inside the card, whatever its width: nothing can overlap
                className="flex items-start gap-3 rounded-lg border border-border p-3"
              >
                <MediaThumb media={item.media} fit={item.objectFit} size={64} />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <Text
                      as="span"
                      size="xs"
                      variant="muted"
                      className="min-w-0 flex-1 truncate pt-2"
                    >
                      {label(index)}
                      {item.media.originalName
                        ? ` · ${item.media.originalName}`
                        : ''}
                    </Text>
                    <div className="flex shrink-0 items-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t('up')}
                        disabled={disabled || index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <Icon name="arrow-up" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t('down')}
                        disabled={disabled || index === value.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <Icon name="arrow-down" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghostDestructive"
                        size="icon"
                        aria-label={t('remove')}
                        disabled={disabled}
                        onClick={() =>
                          onChange(value.filter((_, i) => i !== index))
                        }
                      >
                        <Icon name="delete" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Segmented aria-label={t('fit')} className="w-fit">
                      {MEDIA_FITS.map(fit => (
                        <button
                          key={fit}
                          type="button"
                          aria-pressed={item.objectFit === fit}
                          disabled={disabled}
                          onClick={() => update(index, { objectFit: fit })}
                          className={cn(
                            segmentedItemVariants({
                              active: item.objectFit === fit,
                            }),
                            'h-7 px-2.5 text-xs',
                          )}
                        >
                          {t(`fits.${fit}`)}
                        </button>
                      ))}
                    </Segmented>
                    {item.objectFit === 'COVER' ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={disabled}
                        onClick={() => openArea(item.media.id)}
                      >
                        <Icon name="crop" />
                        {t('chooseArea')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      {value.length < MAX_IMAGES ? (
        <ImageField
          label={t('add')}
          aspect={CARD_ASPECT}
          variant="add"
          multiple
          maxFiles={Math.min(MAX_IMAGES - value.length, UPLOADS_PER_PICK)}
          // Always empty: uploaded images join the list and the tile is ready for more
          value={null}
          disabled={disabled}
          onChange={media => {
            if (media) {
              add([media]);
            }
          }}
          onAdd={add}
        />
      ) : null}

      <Dialog
        open={editing !== undefined}
        onOpenChange={open => {
          if (!open) {
            closeArea();
          }
        }}
      >
        {editing ? (
          <DialogContent closeLabel={t('areaClose')}>
            <DialogTitle>
              {t('areaTitle', { photo: label(editingIndex) })}
            </DialogTitle>
            <DialogDescription>
              {queue.total > 1
                ? `${t('areaStep', { step, total: queue.total })} `
                : ''}
              {t('areaDescription')}
            </DialogDescription>
            <ImageField
              label={t('areaPreview')}
              aspect={CARD_ASPECT}
              value={editing.media}
              disabled={disabled}
              onChange={media => {
                if (media) {
                  // A replaced photo keeps its place in the gallery (and in the queue)
                  update(editingIndex, { media });
                  setQueue(current => ({
                    ...current,
                    ids: [media.id, ...current.ids.slice(1)],
                  }));
                } else {
                  onChange(value.filter((_, i) => i !== editingIndex));
                  nextArea();
                }
              }}
            />
            <div className="flex justify-end">
              <Button type="button" onClick={nextArea}>
                {queue.ids.length > 1 ? t('areaNext') : t('areaDone')}
              </Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}

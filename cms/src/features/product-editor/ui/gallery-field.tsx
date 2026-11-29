'use client';

import { type ComponentType } from 'react';

import { useTranslations } from 'next-intl';

import { type Media } from '@/entities/media';
import { MEDIA_FITS, type MediaFit } from '@/entities/product';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import { MediaThumb } from './media-thumb';

/** The image picker the page plugs in (`MediaField` of `features/upload-media`). */
export interface ProductImageFieldProps {
  label: string;
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: '570/585' | '16/9';
  disabled?: boolean;
}

export type GalleryItem = { media: Media; objectFit: MediaFit };

interface GalleryFieldProps {
  value: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  ImageField: ComponentType<ProductImageFieldProps>;
  disabled?: boolean;
}

const MAX_IMAGES = 30;

/**
 * The product gallery: ordered, the first is the lead image. New images come from the plugged-in
 * upload field; a repeated image is not added twice.
 */
export function GalleryField({
  value,
  onChange,
  ImageField,
  disabled = false,
}: GalleryFieldProps) {
  const t = useTranslations('products.gallery');

  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    if (item) {
      next.splice(to, 0, item);
      onChange(next);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {value.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('empty')}
        </Text>
      ) : (
        <ol className="flex flex-col gap-2">
          {value.map((item, index) => (
            <li
              key={item.media.id}
              className="flex items-center gap-3 rounded-lg border border-border p-2"
            >
              <MediaThumb media={item.media} size={64} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Text as="span" size="xs" variant="muted" className="truncate">
                  {index === 0 ? t('lead') : t('position', { n: index + 1 })}
                  {item.media.originalName
                    ? ` · ${item.media.originalName}`
                    : ''}
                </Text>
                <Select
                  aria-label={t('fit')}
                  value={item.objectFit}
                  disabled={disabled}
                  onChange={event =>
                    onChange(
                      value.map((other, i) =>
                        i === index
                          ? {
                              ...other,
                              objectFit:
                                MEDIA_FITS.find(
                                  fit => fit === event.target.value,
                                ) ?? other.objectFit,
                            }
                          : other,
                      ),
                    )
                  }
                >
                  {MEDIA_FITS.map(fit => (
                    <option key={fit} value={fit}>
                      {t(`fits.${fit}`)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex shrink-0 flex-col">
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
              </div>
              <Button
                type="button"
                variant="ghostDestructive"
                size="icon"
                aria-label={t('remove')}
                disabled={disabled}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <Icon name="delete" />
              </Button>
            </li>
          ))}
        </ol>
      )}
      {value.length < MAX_IMAGES ? (
        <ImageField
          label={t('add')}
          aspect="570/585"
          // Always empty: an uploaded image joins the list and the field is ready for the next
          value={null}
          disabled={disabled}
          onChange={media => {
            if (media && !value.some(item => item.media.id === media.id)) {
              onChange([...value, { media, objectFit: 'COVER' }]);
            }
          }}
        />
      ) : null}
    </div>
  );
}

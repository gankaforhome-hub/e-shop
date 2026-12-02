import { type Media } from '@/entities/media';
import { getMediaThumbnail, type MediaFit } from '@/entities/product';
import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

interface MediaThumbProps {
  media: Media | null;
  /** Square side in px */
  size?: 40 | 48 | 64;
  /** How the storefront card shows it: cropped to fill, or whole with margins */
  fit?: MediaFit;
  className?: string;
}

const SIZE_CLASS = { 40: 'size-10', 48: 'size-12', 64: 'size-16' } as const;

/** A square preview of an image (or a placeholder icon). */
export function MediaThumb({
  media,
  size = 48,
  fit = 'COVER',
  className,
}: MediaThumbProps) {
  const thumbnail = getMediaThumbnail(media);
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted',
        SIZE_CLASS[size],
        className,
      )}
    >
      {thumbnail ? (
        // Storage files are served as they are: the CMS has no image optimizer
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnail.publicUrl}
          alt=""
          loading="lazy"
          draggable={false}
          width={size}
          height={size}
          style={
            fit === 'COVER'
              ? {
                  objectPosition: media?.objectPosition,
                  // The storefront zooms around the focal point the same way
                  ...(media &&
                    media.zoom > 1 && {
                      transform: `scale(${media.zoom})`,
                      transformOrigin: media.objectPosition,
                    }),
                }
              : undefined
          }
          className={cn(
            'size-full',
            fit === 'COVER' ? 'object-cover' : 'object-contain p-1.5',
          )}
        />
      ) : (
        <Icon name="products" className="size-5 text-muted-foreground" />
      )}
    </span>
  );
}
